"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

export interface LineageGenre {
  id: string;
  name: string;
  href: string;
  era: string;
  start: number;
  end: number;
  /** Genres this one grew out of or is a kind of, drawn as lines. */
  from: string[];
  /** Genres in the chart that shaped this one, drawn as fainter lines. */
  influence: string[];
  /** The names of what shaped this genre without it coming from them, given in the caption only. */
  shapedBy: string[];
}

const FIRST = 1880;
const LAST = 2026;
const ROW = 30;
const TOP = 20;
const LEFT = 2;
const RIGHT = 2;

// Genre names are common nouns in running text, except where they open with a people or a place.
const PROPER = /^(Ghanaian|Dagbon|Frafra|Dagbani|Kasena|Sisaala)\b/;
const inText = (name: string) => (PROPER.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1));
const list = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);

/**
 * Ghanaian popular music as a family tree laid on a time line. Each genre is a bar from the years it began to the
 * years it faded, or to today, and a line drops from the genre it grew out of to where it begins. Choosing a genre
 * lights its ancestors and descendants in the collection's colour and says in words what it came from and led to.
 */
export function Lineage({ genres, first = "mus-hiplife" }: { genres: LineageGenre[]; first?: string }) {
  // The chart is drawn at the width it has on screen, so its type stays at the size of the page's own labels.
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(1100);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(760, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // On a narrow screen the chart scrolls sideways, so it opens on the chosen genre rather than on the 1880s.
  const opened = useRef(false);
  useEffect(() => {
    const el = box.current;
    const g0 = genres.find((c) => c.id === on);
    if (!el || !g0 || opened.current || el.scrollWidth <= el.clientWidth) return;
    opened.current = true;
    el.scrollLeft = Math.max(0, x(g0.start) - el.clientWidth * 0.35);
  });
  const x = (year: number) => LEFT + ((Math.max(FIRST, Math.min(LAST, year)) - FIRST) / (LAST - FIRST)) * (W - LEFT - RIGHT);
  const [on, setOn] = useState(genres.some((g) => g.id === first) ? first : genres[0]?.id);
  const by = useMemo(() => new Map(genres.map((g) => [g.id, g])), [genres]);
  const row = useMemo(() => new Map(genres.map((g, i) => [g.id, i])), [genres]);
  const children = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const g of genres) for (const p of [...g.from, ...g.influence]) m.set(p, [...(m.get(p) ?? []), g.id]);
    return m;
  }, [genres]);

  // Everything above the chosen genre and everything below it, so the whole line of descent lights up.
  const lit = useMemo(() => {
    const s = new Set<string>();
    const walk = (start: string, next: (id: string) => string[]) => {
      const seen = new Set<string>([start]);
      const queue = [start];
      while (queue.length) {
        for (const n of next(queue.shift()!)) {
          if (seen.has(n)) continue;
          seen.add(n);
          s.add(n);
          queue.push(n);
        }
      }
    };
    if (on) {
      s.add(on);
      walk(on, (id) => [...(by.get(id)?.from ?? []), ...(by.get(id)?.influence ?? [])]);
      walk(on, (id) => children.get(id) ?? []);
    }
    return s;
  }, [on, by, children]);

  const g = on ? by.get(on) : undefined;
  const heirs = (id: string) => genres.filter((c) => c.from.includes(id)).map((c) => c.id);
  const shaped = (id: string) => genres.filter((c) => c.influence.includes(id)).map((c) => c.id);
  const names = (ids: string[]) => ids.map((id) => by.get(id)?.name).filter((n): n is string => !!n).map(inText);
  const H = TOP + genres.length * ROW + 30;
  const ticks = [1880, 1900, 1920, 1940, 1960, 1980, 2000, 2020];

  return (
    <section className="lineage" aria-labelledby="lineage-title">
      <h2 id="lineage-title" className="t-h3">
        How the genres grew out of each other
      </h2>
      <div className="lineage-scroll" ref={box}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="A time line of Ghanaian music genres from the 1880s to today, with lines from each genre to the ones that grew out of it">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={x(t)} x2={x(t)} y1={TOP - 6} y2={H - 26} className="lineage-tick" />
              <text x={x(t)} y={H - 8} className="lineage-year" textAnchor={t === FIRST ? "start" : "middle"}>
                {t}
              </text>
            </g>
          ))}
          {genres.flatMap((c) =>
            [...c.from.map((p) => [p, ""] as const), ...c.influence.map((p) => [p, " soft"] as const)]
              .filter(([p]) => row.has(p))
              .map(([p, soft]) => {
                const y1 = TOP + row.get(p)! * ROW + 17;
                const y2 = TOP + row.get(c.id)! * ROW + 17;
                const at = x(Math.max(c.start, by.get(p)!.start));
                const hot = lit.has(c.id) && lit.has(p);
                return <path key={`${p}-${c.id}`} d={`M${at} ${y1} V${y2}`} className={`lineage-edge${soft}${hot ? " on" : ""}`} />;
              }),
          )}
          {genres.map((c, i) => {
            const y = TOP + i * ROW;
            const x1 = x(c.start);
            const x2 = Math.max(x(c.end), x1 + 6);
            const late = x1 > W * 0.72;
            return (
              <g
                key={c.id}
                className={c.id === on ? "lineage-row is-on" : lit.has(c.id) ? "lineage-row is-lit" : "lineage-row"}
                tabIndex={0}
                role="button"
                aria-pressed={c.id === on}
                aria-label={`${c.name}, ${c.era}`}
                onClick={() => setOn(c.id)}
                onMouseEnter={() => setOn(c.id)}
                onFocus={() => setOn(c.id)}
                onKeyDown={(ev) => {
                  if (ev.key === "Enter" || ev.key === " ") {
                    ev.preventDefault();
                    setOn(c.id);
                  }
                }}
              >
                <rect x={0} y={y} width={W} height={ROW} className="lineage-hit" />
                <rect x={x1} y={y + 16} width={x2 - x1} height={3} className="lineage-bar" />
                <text x={late ? x1 - 8 : x1} y={late ? y + 21 : y + 11} textAnchor={late ? "end" : "start"} className="lineage-name">
                  {c.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      {g ? (
        <p className="lineage-caption" aria-live="polite">
          <span className="t-ink">
            {g.name}, {g.era.charAt(0).toLowerCase() + g.era.slice(1)}.
          </span>{" "}
          {g.from.length ? `Grew out of ${list(names(g.from))}. ` : ""}
          {g.shapedBy.length ? `Shaped by ${list(g.shapedBy.map(inText))}. ` : ""}
          {heirs(g.id).length ? `Gave rise to ${list(names(heirs(g.id)))}. ` : ""}
          {shaped(g.id).length ? `Shaped ${list(names(shaped(g.id)))}. ` : ""}
          <Link className="link" href={g.href}>
            Read about {inText(g.name)}
          </Link>
        </p>
      ) : null}
      <ul style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
        {genres.map((c) => (
          <li key={c.id}>
            {c.name}, {c.era}.{c.from.length ? ` Grew out of ${list(names(c.from))}.` : ""}
            {c.shapedBy.length ? ` Shaped by ${list(c.shapedBy.map(inText))}.` : ""}
          </li>
        ))}
      </ul>
    </section>
  );
}
