"use client";

import { srcSet } from "@/lib/photo";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { Picture } from "@/lib/media";
import type { Playable } from "@/lib/player";
import { Cover, GhanaMap, Gloss, PLACE_KINDS, PlayButton, Stepper, usePlayer, Wave, type GridRhythm, type MapPin, type MapRegion, type Spine } from "./instruments";

const f = (n: number) => Math.round(n * 100) / 100;
const plainCase = (value: string) => value.replace(/\s*&\s*/g, " and ").replace(/(?<=.)\b[A-Z][a-z]+/g, (word) => word.toLowerCase());

export interface HeroData {
  build: { day: number; month: number; date: string; fest: number; bell: number };
  total: number;
  collections: Array<{ key: string; title: string; count: number }>;
  days: Array<{ name: string; local: string; male: string; female: string }>;
  weeks: Array<{
    tradition: string;
    rows: Array<{ day: string; male: string; female: string }>;
  }>;
  scores: Array<GridRhythm & { href: string; line: string }>;
  /** For each month, one clause for each of its festivals. */
  months: Array<Array<{ lead: string; name: string; tail: string; href: string }>>;
  monthNames: string[];
  monthFestivals: Array<Array<{ name: string; href: string; where: string }>>;
  rhythms: Array<Playable & { name: string; line: string; href: string; where: string }>;
  regions: Array<MapRegion & { languages: string }>;
  peoples: Array<{
    id: string;
    name: string;
    href: string;
    regionIds: string[];
    phrase: string;
    lang?: string;
    meaning: string;
    where: string;
  }>;
  proverbs: Array<{
    id: string;
    href: string;
    words: string[];
    gloss: string[];
    lang?: string;
    language: string;
    meaning: string;
  }>;
  objects: Picture[];
  symbols: Array<{
    id: string;
    name: string;
    href: string;
    meaning: string;
    people: string;
    svg: string;
  }>;
  places: MapPin[];
  archives: Array<{
    id: string;
    name: string;
    organization: string;
    medium: string;
    href: string;
  }>;
  reading: Spine[];
  stories: Array<{ id: string; href: string; title: string; line: string; from: string }>;
  recordings: Array<{ id: string; href: string; title: string; year: string; line: string }>;
  /** A few records from each collection without a plate of its own. */
  samples: Record<string, Array<{ id: string; href: string; title: string; line: string; pic?: Picture }>>;
}

function Frame({ children, cap, side }: { children: ReactNode; cap: ReactNode; side?: ReactNode }) {
  return (
    <>
      <div className="stage">
        <div className="in">{children}</div>
      </div>
      <div className="cap">
        <p>{cap}</p>
        {side}
      </div>
    </>
  );
}

function Credit({ pic }: { pic: Picture }) {
  return (
    <a className="link" href={pic.source} rel="noreferrer">
      {pic.license === "CC0" ? `${pic.credit}, CC0` : `${pic.detail}, ${pic.license}`}
    </a>
  );
}

function RegionsPlate({ data }: { data: HeroData }) {
  const [i, setI] = useState(() =>
    Math.max(
      0,
      data.regions.findIndex((r) => r.id === "reg-ashanti"),
    ),
  );
  const region = data.regions[i];
  return (
    <Frame
      cap={
        <>
          <b>
            <Link href={region.href}>{region.name}</Link>
          </b>{" "}
          The capital is {region.capital} and people here speak {region.languages}.
        </>
      }
      side={<Stepper index={i} count={data.regions.length} onStep={setI} noun="region" />}
    >
      <GhanaMap
        regions={data.regions}
        on={region.id}
        onRegion={(id) => {
          const next = data.regions.findIndex((r) => r.id === id);
          if (next >= 0) setI(next);
        }}
        style={{ height: "100%", width: "auto" }}
      />
    </Frame>
  );
}

function PeoplesPlate({ data }: { data: HeroData }) {
  const [i, setI] = useState(0);
  const p = data.peoples[i];
  return (
    <Frame
      cap={
        <>
          <b>
            <Link href={p.href}>{p.name}</Link>
          </b>{" "}
          {p.meaning}. {p.where}.
        </>
      }
      side={<Stepper index={i} count={data.peoples.length} onStep={setI} noun="people" />}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: "100%",
          height: "100%",
          gap: 16,
        }}
      >
        <p className="plate-big t-native" lang={p.lang}>
          {p.phrase}
        </p>
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: "flex",
            justifyContent: "flex-end",
          }}
        >
          <GhanaMap regions={data.regions} lit={p.regionIds} linked={false} label={`Where the ${p.name} live`} style={{ height: "100%", width: "auto" }} />
        </div>
      </div>
    </Frame>
  );
}

function NamesPlate({ data, today }: { data: HeroData; today: number }) {
  const [i, setI] = useState(0);
  const week = data.weeks[i];
  return (
    <Frame
      cap={
        <>
          <b>
            <Link href="/names">{week.tradition} day names</Link>
          </b>{" "}
          A child takes the name of the weekday it was born on.
        </>
      }
      side={data.weeks.length > 1 ? <Stepper index={i} count={data.weeks.length} onStep={setI} noun="tradition" /> : undefined}
    >
      <table className="week">
        <caption className="sr-only">{week.tradition} names for boys and girls by day of birth</caption>
        <thead>
          <tr>
            <th scope="col">Born on</th>
            <th scope="col">Boy</th>
            <th scope="col">Girl</th>
          </tr>
        </thead>
        <tbody>
          {week.rows.map((row, d) => (
            <tr key={d} className={d === today ? "now" : ""} aria-current={d === today ? "date" : undefined}>
              <th scope="row">{row.day}</th>
              <td>{row.male}</td>
              <td>{row.female}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Frame>
  );
}

function RhythmsPlate({ data }: { data: HeroData }) {
  const [i, setI] = useState(0);
  const r = data.scores[i];
  return (
    <Frame
      cap={
        <>
          <b>
            <Link href={r.href}>{r.name}</Link>
          </b>{" "}
          {r.line}
        </>
      }
      side={<Stepper index={i} count={data.scores.length} onStep={setI} noun="rhythm" />}
    >
      <div className="listen">
        <Wave key={r.id} playable={r} per={5} />
        <PlayButton playable={r} name={r.name} />
      </div>
    </Frame>
  );
}

function FestivalsPlate({ data, month }: { data: HeroData; month: number }) {
  const [on, setOn] = useState(month);
  const list = data.monthFestivals[on];
  return (
    <Frame
      cap={
        <>
          <b>
            <Link href="/festivals">{data.monthNames[on]}</Link>
          </b>{" "}
          {list.length === 0 ? "No festival in the library falls in this month." : list.length === 1 ? "One festival falls in this month." : `${list.length} festivals fall in this month.`}
        </>
      }
      side={<Stepper index={on} count={12} onStep={setOn} noun="month" />}
    >
      <div style={{ width: "100%", alignSelf: "center" }}>
        <p className="plate-big" style={{ color: "var(--accent)", marginBottom: 14 }}>
          {data.monthNames[on]}
        </p>
        <ol className="bill" key={on}>
          {list.slice(0, 5).map((f, i) => (
            <li key={f.href} style={{ "--i": i } as React.CSSProperties}>
              <Link href={f.href}>{f.name}</Link>
              <span>{f.where}</span>
            </li>
          ))}
        </ol>
      </div>
    </Frame>
  );
}

function ProverbsPlate({ data }: { data: HeroData }) {
  const [i, setI] = useState(0);
  const p = data.proverbs[i];
  return (
    <Frame
      cap={
        <>
          <b>
            <Link href={p.href}>{p.language}</Link>
          </b>{" "}
          {p.meaning}
        </>
      }
      side={<Stepper index={i} count={data.proverbs.length} onStep={setI} noun="proverb" />}
    >
      <div style={{ width: "100%", alignSelf: "center" }}>
        <Gloss words={p.words} gloss={p.gloss} lang={p.lang} className="plate-mid" />
      </div>
    </Frame>
  );
}

function Tilt({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      style={{
        width: "100%",
        height: "100%",
        display: "grid",
        gridTemplate: "minmax(0, 1fr) / minmax(0, 1fr)",
        placeItems: "center",
      }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || !ref.current) return;
        const box = ref.current.getBoundingClientRect();
        ref.current.style.setProperty("--mx", String(((e.clientX - box.left) / box.width - 0.5) * 2));
        ref.current.style.setProperty("--my", String(((e.clientY - box.top) / box.height - 0.5) * 2));
      }}
      onPointerLeave={() => {
        ref.current?.style.setProperty("--mx", "0");
        ref.current?.style.setProperty("--my", "0");
      }}
    >
      {children}
    </div>
  );
}

function ObjectsPlate({ data }: { data: HeroData }) {
  const [i, setI] = useState(0);
  const o = data.objects[i];
  // The objects either side are fetched ahead, so stepping to one shows it at once.
  useEffect(() => {
    for (const k of [i + 1, i - 1]) {
      const next = data.objects[(k + data.objects.length) % data.objects.length];
      const img = new Image();
      img.sizes = "(max-width: 900px) 80vw, 40vw";
      img.srcset = srcSet(next.src, next.width) ?? "";
      img.src = next.src;
    }
  }, [i, data.objects]);
  return (
    <Frame
      cap={
        <>
          <b>{o.title}</b> {o.brief ?? o.detail} <Credit pic={o} />
        </>
      }
      side={<Stepper index={i} count={data.objects.length} onStep={setI} noun="object" />}
    >
      <Tilt>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={o.src} src={o.src} srcSet={srcSet(o.src, o.width)} sizes="(max-width: 900px) 80vw, 40vw" width={o.width} height={o.height} alt={o.alt} className="cut tilt" style={{ maxHeight: "92%", maxWidth: "88%" }} decoding="async" />
      </Tilt>
    </Frame>
  );
}

function SymbolsPlate({ data }: { data: HeroData }) {
  const [i, setI] = useState(0);
  const s = data.symbols[i];
  return (
    <Frame
      cap={
        <>
          <b>
            <Link href={s.href}>{s.name}</Link>
          </b>{" "}
          {s.people}. {s.meaning}
        </>
      }
      side={<Stepper index={i} count={data.symbols.length} onStep={setI} noun="symbol" />}
    >
      <Tilt>
        <span key={s.id} className="glyph tilt" role="img" aria-label={`The ${s.name} symbol`} style={{ height: "min(64%, 320px)", aspectRatio: "1" }} dangerouslySetInnerHTML={{ __html: s.svg }} />
      </Tilt>
    </Frame>
  );
}

/** The map walks itself from place to place until someone points at one. */
function PlacesPlate({ data }: { data: HeroData }) {
  const [i, setI] = useState(0);
  const held = useRef(false);
  const count = data.places.length;
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      if (!held.current && !document.hidden) setI((n) => (n + 1) % count);
    }, 2400);
    return () => clearInterval(timer);
  }, [count]);
  const pin = data.places[i];
  return (
    <Frame
      cap={
        <>
          <b>
            <Link href={pin.href ?? "/places"}>{pin.name}</Link>
          </b>{" "}
          {PLACE_KINDS[pin.kind].one} at {pin.town}.
        </>
      }
      side={<Stepper index={i} count={count} onStep={setI} noun="place" />}
    >
      <div
        style={{ height: "100%", display: "grid", placeItems: "center" }}
        onPointerEnter={() => (held.current = true)}
        onPointerLeave={() => (held.current = false)}
        onFocus={() => (held.current = true)}
        onBlur={() => (held.current = false)}
      >
        <GhanaMap
          regions={data.regions}
          linked={false}
          pins={data.places}
          pinOn={pin.id}
          pinScale={2.1}
          onPin={(id) => {
            const next = data.places.findIndex((p) => p.id === id);
            if (next >= 0) setI(next);
          }}
          className="quiet tour"
          label="Map of historic places in Ghana"
          style={{ height: "100%", width: "auto" }}
        />
      </div>
    </Frame>
  );
}

function ArchivesPlate({ data }: { data: HeroData }) {
  const [i, setI] = useState(0);
  const n = data.archives.length;
  const picked = data.archives[i];
  const shown = Array.from({ length: Math.min(5, n) }, (_, k) => (i + k) % n);
  return (
    <Frame
      cap={
        <>
          <b>
            <a href={picked.href} rel="noreferrer">
              <span className="ext">{picked.name}</span>
            </a>
          </b>{" "}
          {plainCase(picked.medium)}, kept by {picked.organization}.
        </>
      }
      side={<Stepper index={i} count={n} onStep={setI} noun="archive" />}
    >
      <ol className="bill index">
        {shown.map((k, row) => (
          <li key={data.archives[k].id} style={{ "--i": row } as React.CSSProperties}>
            <button type="button" aria-pressed={k === i} onClick={() => setI(k)}>
              {data.archives[k].name}
            </button>
          </li>
        ))}
      </ol>
    </Frame>
  );
}

function ReadingPlate({ data }: { data: HeroData }) {
  const [i, setI] = useState(0);
  const book = data.reading[i];
  return (
    <Frame
      cap={
        <>
          <b>
            <Link href={book.href}>{book.title.split(":")[0]}</Link>
          </b>{" "}
          {book.author}, {book.year}.{book.free ? " Free to read online." : ""}
        </>
      }
      side={<Stepper index={i} count={data.reading.length} onStep={setI} noun="book" />}
    >
      <Tilt>
        <Cover key={book.id} book={book} className="tilt" style={{ height: "86%" }} />
      </Tilt>
    </Frame>
  );
}

function StoriesPlate({ data }: { data: HeroData }) {
  const [i, setI] = useState(0);
  const t = data.stories[i];
  return (
    <Frame
      cap={
        <>
          <b>
            <Link href={t.href}>{t.title}</Link>
          </b>{" "}
          {t.from}
        </>
      }
      side={<Stepper index={i} count={data.stories.length} onStep={setI} noun="story" />}
    >
      <p key={t.id} className="plate-big plate-tale">
        {t.line}
      </p>
    </Frame>
  );
}

function RecordingsPlate({ data }: { data: HeroData }) {
  const [i, setI] = useState(0);
  const n = data.recordings.length;
  const picked = data.recordings[i];
  const shown = Array.from({ length: Math.min(5, n) }, (_, k) => (i + k) % n);
  return (
    <Frame
      cap={
        <>
          <b>
            <Link href={picked.href}>{picked.title}</Link>
          </b>{" "}
          {picked.line}
        </>
      }
      side={<Stepper index={i} count={n} onStep={setI} noun="recording" />}
    >
      <ol className="bill index dated">
        {shown.map((k, row) => (
          <li key={data.recordings[k].id} style={{ "--i": row } as React.CSSProperties}>
            <button type="button" aria-pressed={k === i} onClick={() => setI(k)}>
              <span>{data.recordings[k].year}</span>
              {data.recordings[k].title}
            </button>
          </li>
        ))}
      </ol>
    </Frame>
  );
}

/** One of a collection's own records: its photograph when it has one, otherwise its first sentence set large. */
function SamplePlate({ items }: { items: HeroData["samples"][string] }) {
  const [i, setI] = useState(0);
  const r = items[i];
  return (
    <Frame
      cap={
        <>
          <b>
            <Link href={r.href}>{r.title}</Link>
          </b>
          {r.pic ? (
            <>
              {" "}
              {r.line} <Credit pic={r.pic} />
            </>
          ) : null}
        </>
      }
      side={<Stepper index={i} count={items.length} onStep={setI} noun="record" />}
    >
      {r.pic ? (
        <Tilt>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={r.pic.src} src={r.pic.src} srcSet={srcSet(r.pic.src, r.pic.width)} sizes="(max-width: 900px) 80vw, 40vw" width={r.pic.width} height={r.pic.height} alt={r.pic.alt} className="tilt" style={{ maxHeight: "92%", maxWidth: "88%", objectFit: "contain" }} decoding="async" />
        </Tilt>
      ) : (
        <p key={r.id} className="plate-big plate-tale">
          {r.line}
        </p>
      )}
    </Frame>
  );
}

function Plate({ k, data, today }: { k: string; data: HeroData; today: { day: number; month: number; fest: number; bell: number } }) {
  switch (k) {
    case "regions":
      return <RegionsPlate data={data} />;
    case "peoples":
      return <PeoplesPlate data={data} />;
    case "names":
      return <NamesPlate data={data} today={today.day} />;
    case "rhythms":
      return <RhythmsPlate data={data} />;
    case "festivals":
      return <FestivalsPlate data={data} month={today.month} />;
    case "proverbs":
      return <ProverbsPlate data={data} />;
    case "symbols":
      return data.symbols.length ? <SymbolsPlate data={data} /> : <ObjectsPlate data={data} />;
    case "places":
      return <PlacesPlate data={data} />;
    case "archives":
      return <ArchivesPlate data={data} />;
    case "reading":
      return data.reading.length ? <ReadingPlate data={data} /> : <ObjectsPlate data={data} />;
    case "stories":
      return data.stories.length ? <StoriesPlate data={data} /> : <ObjectsPlate data={data} />;
    case "recordings":
      return data.recordings.length ? <RecordingsPlate data={data} /> : <ObjectsPlate data={data} />;
    case "objects":
      return <ObjectsPlate data={data} />;
    default:
      return data.samples[k]?.length ? <SamplePlate items={data.samples[k]} /> : <ObjectsPlate data={data} />;
  }
}

const SPEED = 34; // pixels a second

export function Hero({ data }: { data: HeroData }) {
  const [current, setCurrent] = useState("objects");
  const [today, setToday] = useState(data.build);
  const [paused, setPaused] = useState(false);
  const player = usePlayer();
  const track = useRef<HTMLDivElement>(null);
  const hold = useRef({
    row: false,
    plate: false,
    focus: false,
    until: 0,
    visible: true,
    audio: false,
    paused: false,
  });
  const head = useRef("");
  const drag = useRef({ active: false, moved: 0, x: 0 });

  useEffect(() => {
    const now = new Date();
    // The same sums as the script in the page's head, so the sentence and the play button agree.
    const dayNumber = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
    setToday((t) => ({ ...t, day: now.getDay(), month: now.getMonth(), fest: (now.getDate() - 1) % data.months[now.getMonth()].length, bell: dayNumber % data.rhythms.length }));
  }, [data]);

  useEffect(() => {
    hold.current.audio = player.id !== null;
  }, [player.id]);

  const pick = useCallback((key: string) => {
    head.current = key;
    setCurrent(key);
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const first = el.firstElementChild as HTMLElement;
    let last = 0;
    let frame = 0;

    // Open with the row turned so that Objects, the plate already showing, sits under the playhead.
    const opening = first.querySelector<HTMLElement>('a[data-k="objects"]');
    if (opening && !still.matches) el.scrollLeft = Math.max(0, opening.offsetLeft - first.offsetLeft - el.clientWidth * 0.2 + 12);
    head.current = "objects";
    let pos = el.scrollLeft;

    const underHead = () => {
      const frame = el.getBoundingClientRect();
      const edge = frame.left + frame.width * 0.2;
      for (const a of el.querySelectorAll<HTMLElement>("a[data-k]")) {
        const box = a.getBoundingClientRect();
        if (box.left <= edge && box.right > edge) return a.dataset.k ?? "";
      }
      return "";
    };

    const onScroll = () => {
      const width = first.offsetWidth;
      if (!still.matches && width > 0) {
        if (el.scrollLeft >= width) el.scrollLeft -= width;
        else if (el.scrollLeft <= 0 && drag.current.active) el.scrollLeft += width;
      }
      if (Math.abs(el.scrollLeft - pos) > 2) {
        pos = el.scrollLeft;
        hold.current.until = performance.now() + 2600;
      }
      const key = underHead();
      if (key && key !== head.current && !hold.current.row && !hold.current.plate && !hold.current.focus && !hold.current.audio) {
        head.current = key;
        setCurrent(key);
      }
    };

    const tick = (time: number) => {
      const dt = last ? Math.min(time - last, 64) / 1000 : 0;
      last = time;
      const h = hold.current;
      if (!still.matches && !h.paused && h.visible && !h.row && !h.plate && !h.focus && !h.audio && !drag.current.active && time > h.until && !document.hidden) {
        pos += SPEED * dt;
        const width = first.offsetWidth;
        if (width > 0 && pos >= width) pos -= width;
        el.scrollLeft = pos;
      } else {
        pos = el.scrollLeft;
      }
      frame = requestAnimationFrame(tick);
    };

    const seen = new IntersectionObserver(([entry]) => {
      hold.current.visible = entry.isIntersecting;
    });
    seen.observe(el);
    el.addEventListener("scroll", onScroll, { passive: true });
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      el.removeEventListener("scroll", onScroll);
    };
  }, []);

  const phrase = (key: string) => ({
    "aria-current": current === key ? ("true" as const) : undefined,
    onPointerEnter: (e: React.PointerEvent) => e.pointerType === "mouse" && pick(key),
    "data-c": key,
    onFocus: () => pick(key),
  });

  // Today's rhythm. It moves one down the list each day.
  const bell = data.rhythms[today.bell] ?? data.rhythms[0];

  return (
    <section className="hero" data-c={current}>
      <div className="wrap hero-main">
        <div style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
          <h1 className="today">
            Today is{" "}
            {data.days.map((d, i) => (
              <span key={i} className={`v${i === data.build.day ? " dflt" : ""}`} data-day={i}>
                {d.name}
              </span>
            ))}
            . An Akan boy born today is{" "}
            <Link href="/names" {...phrase("names")}>
              {data.days.map((d, i) => (
                <span key={i} className={`v${i === data.build.day ? " dflt" : ""}`} data-day={i}>
                  {d.male}
                </span>
              ))}
            </Link>{" "}
            and a girl is{" "}
            <Link href="/names" {...phrase("names")}>
              {data.days.map((d, i) => (
                <span key={i} className={`v${i === data.build.day ? " dflt" : ""}`} data-day={i}>
                  {d.female}
                </span>
              ))}
            </Link>
            .{" "}
            {data.months.map((list, m) =>
              list.map((c, f) => (
                <span key={`${m}-${f}`} className={`v${m === data.build.month && f === data.build.fest ? " dflt" : ""}`} data-fest={`${m}-${f}`}>
                  {c.lead}
                  <Link href={c.href} {...phrase("festivals")}>
                    {c.name}
                  </Link>
                  {c.tail}
                </span>
              )),
            )}
            , and somewhere in{" "}
            {data.rhythms.map((b, i) => (
              <span key={i} className={`v${i === data.build.bell ? " dflt" : ""}`} data-bell={i}>
                {b.where ? `the ${b.where} Region ` : "Ghana "}
                <Link href={b.href} {...phrase("rhythms")}>
                  {b.name}
                </Link>
              </span>
            ))}{" "}
            is being played{" "}
            <span className="beat">
              <PlayButton playable={bell} name={`the ${bell.name} bell`} />
              <Wave playable={bell} track={0} per={3} />
            </span>
          </h1>
          <p
            className="t-lede t-mute"
            style={{
              marginTop: "auto",
              paddingBlock: "40px 28px",
              maxWidth: "30em",
            }}
          >
            Ghana Commons is an open library of Ghanaian culture. Its {data.total.toLocaleString("en-GB")} records cover names, festivals, rhythms, proverbs, stories, food and places, and every one names its sources.
          </p>
        </div>
        <div className="plate" onPointerEnter={() => (hold.current.plate = true)} onPointerLeave={() => (hold.current.plate = false)} onFocus={() => (hold.current.focus = true)} onBlur={() => (hold.current.focus = false)}>
          <Plate key={current} k={current} data={data} today={today} />
        </div>
      </div>
      <nav className="reel" aria-label="Collections">
        <button
          type="button"
          className="round reel-pause"
          aria-pressed={paused}
          aria-label="Pause the moving list of collections"
          onClick={() => {
            hold.current.paused = !paused;
            setPaused(!paused);
          }}
        >
          <svg viewBox="0 0 12 12" aria-hidden="true">
            {paused ? <path d="M3.5 2v8l6.5-4z" /> : <path d="M3 2h2v8H3zM7 2h2v8H7z" />}
          </svg>
        </button>
        <div
          className="track wrap"
          ref={track}
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") hold.current.row = true;
          }}
          onPointerLeave={() => {
            hold.current.row = false;
            drag.current.active = false;
          }}
          onFocus={() => (hold.current.focus = true)}
          onBlur={() => (hold.current.focus = false)}
          onPointerDown={(e) => {
            if (e.pointerType === "mouse" && e.button === 0) drag.current = { active: true, moved: 0, x: e.clientX };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d.active || !track.current) return;
            const dx = e.clientX - d.x;
            d.x = e.clientX;
            d.moved += Math.abs(dx);
            track.current.scrollLeft -= dx;
          }}
          onPointerUp={() => (drag.current.active = false)}
          onClickCapture={(e) => {
            if (drag.current.moved > 6) {
              e.preventDefault();
              e.stopPropagation();
            }
            drag.current.moved = 0;
          }}
          onDragStart={(e) => e.preventDefault()}
        >
          {[false, true].map((copy) => (
            <div className="set" key={String(copy)} aria-hidden={copy || undefined}>
              {data.collections
                .filter((c) => c.key !== "food" && c.count > 0 && (c.key !== "recordings" || data.recordings.length > 0))
                .map((c) => (
                  <Link
                    key={c.key}
                    href={`/${c.key}`}
                    data-k={c.key}
                    data-c={c.key}
                    tabIndex={copy ? -1 : undefined}
                    draggable={false}
                    aria-current={current === c.key ? "true" : undefined}
                    onPointerEnter={(e) => e.pointerType === "mouse" && pick(c.key)}
                    onFocus={() => pick(c.key)}
                  >
                    {c.title}
                  </Link>
                ))}
            </div>
          ))}
        </div>
      </nav>
    </section>
  );
}
