"use client";

import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

export interface Stop {
  x: number;
  y: number;
  label: string;
  href?: string;
}

/**
 * Accra's trotro routes as the World Bank surveyed them, drawn out from Circle the first time the map comes into view,
 * with the big stations named on top.
 */
export function RouteMap({ w, h, routes, stops }: { w: number; h: number; routes: string[]; stops: Stop[] }) {
  const ref = useRef<SVGSVGElement>(null);
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setDrawn(true);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setDrawn(true), io.disconnect()), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <figure className="routes" data-drawn={drawn || undefined}>
      <svg ref={ref} viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Map of the trotro routes of Accra, which spread out from Circle">
        {routes.map((d, i) => (
          <path key={i} d={d} pathLength={1} style={{ transitionDelay: `${(i / routes.length) * 1.6}s` }} />
        ))}
        {stops.map((s) => {
          const label = (
            <>
              <circle cx={s.x} cy={s.y} r={6} />
              <text x={s.x + 13} y={s.y + 7}>
                {s.label}
              </text>
            </>
          );
          return s.href ? (
            <Link key={s.label} href={s.href} className="stop">
              {label}
            </Link>
          ) : (
            <g key={s.label} className="stop">
              {label}
            </g>
          );
        })}
      </svg>
      <figcaption className="t-small t-mute">Trotro routes in Accra as surveyed by the World Bank and Accra's transport authorities in 2015, CC BY 4.0.</figcaption>
    </figure>
  );
}

export interface Slogan {
  id: string;
  term: string;
  meaning: string;
  language?: string;
  href: string;
}

/** Splits a long saying into two painted lines, at the space nearest the middle. */
function lines(s: string): string[] {
  if (s.length <= 13) return [s];
  const mid = s.length / 2;
  let cut = -1;
  for (let i = 0; i < s.length; i++) if (s[i] === " " && (cut < 0 || Math.abs(i - mid) < Math.abs(cut - mid))) cut = i;
  return cut < 0 ? [s] : [s.slice(0, cut), s.slice(cut + 1)];
}

const PIVOT = { x: 200, y: 154 };
/** Far enough to take in the whole window: the line of the blade, carried on past its tip, is where the old saying ends. */
const REACH = 240;
const SWEEP = 1150;
/** A wiper's motor turns a crank, so the blade slows into each end of its stroke and is quickest in the middle. */
const crank = (u: number) => 0.5 - 0.5 * Math.cos(Math.PI * u);
const point = (deg: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(PIVOT.x - REACH * Math.cos(a)).toFixed(2)} ${(PIVOT.y - REACH * Math.sin(a)).toFixed(2)}`;
};
/** The wedge of glass between two angles of the blade, measured from the left side of the window over the top. */
const wedge = (a: number, b: number) => {
  const lo = Math.max(0, Math.min(a, b));
  const hi = Math.min(180, Math.max(a, b, lo + 0.01));
  return `M${PIVOT.x} ${PIVOT.y}L${point(lo)}A${REACH} ${REACH} 0 0 1 ${point(hi)}Z`;
};

const GLASS = "M88 56h224q14 0 15 14l4 76q1 14-13 14H82q-14 0-13-14l4-76q1-14 15-14z";

function Saying({ s, clip }: { s: Slogan; clip?: string }) {
  const rows = lines(s.term);
  const longest = Math.max(...rows.map((r) => r.length));
  const size = Math.min(rows.length === 1 ? 30 : 25, 176 / (longest * 0.55));
  const lead = size * 1.12;
  const first = 106 - ((rows.length - 1) * lead) / 2 + size * 0.36;
  const lang = s.language === "Twi" || s.language === "Fante" ? "ak" : s.language === "Ga" ? "gaa" : s.language === "Hausa" ? "ha" : s.language === "Ewe" ? "ee" : "en";
  return (
    <g lang={lang} clipPath={clip ? `url(#${clip})` : undefined} fontSize={size} className="tv-words">
      {rows.map((r, i) => (
        <text key={i} x="200" y={first + i * lead}>
          {r}
        </text>
      ))}
    </g>
  );
}

/**
 * The back of a trotro, drawn as the vans are seen from the next seat in the queue, with a saying lettered across the
 * rear window. Every few seconds the wiper makes one stroke across the glass and leaves the next saying behind it. It
 * rests where the stroke ends, and the next stroke goes back the other way. Choosing a saying from the list sends the
 * wiper across for that one.
 */
export function TrotroBack({ slogans }: { slogans: Slogan[] }) {
  const [at, setAt] = useState(0);
  const [from, setFrom] = useState<number | null>(null);
  const [held, setHeld] = useState(false);
  const [still, setStill] = useState(true);
  const id = useId().replace(/:/g, "");
  const arm = useRef<SVGGElement>(null);
  const fresh = useRef<SVGPathElement>(null);
  const stale = useRef<SVGPathElement>(null);
  /** Where the blade is, in degrees: 0 lying along the bottom of the glass on the left, 180 on the right. */
  const angle = useRef(0);
  const go = (next: number) => {
    if (next === at) return;
    if (!still) setFrom(at);
    setAt(next);
  };
  useEffect(() => setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  useEffect(() => {
    if (held || still || from !== null) return;
    const t = setTimeout(() => {
      if (!document.hidden) go((at + 1) % slogans.length);
    }, 3600);
    return () => clearTimeout(t);
  });
  useLayoutEffect(() => {
    if (from === null) return;
    const start = angle.current;
    const end = start < 90 ? 180 : 0;
    const set = (deg: number) => {
      angle.current = deg;
      fresh.current?.setAttribute("d", wedge(start, deg));
      stale.current?.setAttribute("d", wedge(deg, end));
      arm.current?.setAttribute("transform", `rotate(${deg.toFixed(2)} ${PIVOT.x} ${PIVOT.y})`);
    };
    set(start);
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const u = Math.min(1, (now - t0) / (SWEEP * (Math.abs(end - start) / 180)));
      set(start + (end - start) * crank(u));
      if (u < 1) raf = requestAnimationFrame(tick);
      else setFrom(null);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [from, at]);
  const s = slogans[at];
  return (
    <div className="trotro" onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)} onPointerLeave={() => setHeld(false)}>
      <svg viewBox="0 0 400 332" className="trotro-van" role="img" aria-label={`The back of a trotro with ${s.term} on the rear window`}>
        <defs>
          <clipPath id={`${id}new`}>
            <path ref={fresh} d={wedge(0, 0)} />
          </clipPath>
          <clipPath id={`${id}old`}>
            <path ref={stale} d={wedge(0, 180)} />
          </clipPath>
          <clipPath id={`${id}glass`}>
            <path d={GLASS} />
          </clipPath>
        </defs>
        <path d="M0 326.500H400" className="tv-ground" />
        <path d="M92 40V30h216v10M132 30v10M168 30v10M232 30v10M268 30v10" className="tv-line" />
        <path d="M58 40h284q20 0 22 20l8 206q0 14-14 14H42q-14 0-14-14l8-206q2-20 22-20z" className="tv-line tv-body" />
        <path d={GLASS} className="tv-glass" />
        <g clipPath={`url(#${id}glass)`}>
          <path d="M112 56 92 100M138 56l-30 70" className="tv-shine" />
          {from !== null ? <Saying key={`old${from}`} s={slogans[from]} clip={`${id}old`} /> : null}
          <Saying key={`new${at}`} s={s} clip={from !== null ? `${id}new` : undefined} />
        </g>
        <g ref={arm} transform={`rotate(0 ${PIVOT.x} ${PIVOT.y})`}>
          <path d="M200 154H148" className="tv-line" />
          <path d="M194 154H104" className="tv-blade" />
          <circle cx="200" cy="154" r="3.500" className="tv-line tv-body" />
        </g>
        <path d="M200 162v86" className="tv-line tv-thin" />
        <path d="M186 176h28" className="tv-line" />
        <rect x="40" y="178" width="15" height="62" rx="3" className="tv-line" />
        <rect x="345" y="178" width="15" height="62" rx="3" className="tv-line" />
        <path d="M40 224h15M345 224h15" className="tv-line tv-thin" />
        <rect x="160" y="248" width="80" height="20" rx="2" className="tv-line tv-body" />
        <text x="200" y="262" className="tv-plate">
          GW 2417-19
        </text>
        <path d="M20 280h360v14q0 6-6 6H26q-6 0-6-6z" className="tv-line tv-body" />
        <path d="M62 300v22q0 4 4 4h34q4 0 4-4v-22M296 300v22q0 4 4 4h34q4 0 4-4v-22" className="tv-line tv-body" />
      </svg>
      <div className="trotro-say" aria-live="polite">
        <Link href={s.href} className="trotro-term">
          {s.term}
        </Link>
        <p>{s.meaning.charAt(0).toUpperCase() + s.meaning.slice(1)}.</p>
        {s.language && s.language !== "English" ? <p className="t-small t-mute">{s.language}</p> : null}
        <div className="trotro-go">
          <button type="button" onClick={() => go((at - 1 + slogans.length) % slogans.length)} aria-label="The saying before">
            <svg viewBox="0 0 10 10" aria-hidden="true">
              <path d="M6.500 1.500 3 5l3.500 3.500" />
            </svg>
          </button>
          <button type="button" onClick={() => go((at + 1) % slogans.length)} aria-label="The next saying">
            <svg viewBox="0 0 10 10" aria-hidden="true">
              <path d="M3.500 1.500 7 5 3.500 8.500" />
            </svg>
          </button>
        </div>
      </div>
      <ul className="trotro-list">
        {slogans.map((x, i) => (
          <li key={x.id}>
            <button type="button" aria-pressed={i === at} onClick={() => go(i)}>
              <b>{x.term}</b> <span>{x.meaning}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
