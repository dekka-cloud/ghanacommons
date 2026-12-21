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

const PIVOT = { x: 200, y: 150 };
const REACH = 97;
const SWEEP = 950;
const BACK = 650;
const ease = (u: number) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);
const point = (deg: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(PIVOT.x - REACH * Math.cos(a)).toFixed(2)} ${(PIVOT.y - REACH * Math.sin(a)).toFixed(2)}`;
};
/** The part of the glass the blade has crossed, from where it rests on the left to the angle it has reached. */
const swept = (deg: number) => `M${PIVOT.x} ${PIVOT.y}L${point(0)}A${REACH} ${REACH} 0 0 1 ${point(Math.max(0.01, deg))}Z`;
const unswept = (deg: number) => `M${PIVOT.x} ${PIVOT.y}L${point(Math.min(179.99, deg))}A${REACH} ${REACH} 0 0 1 ${point(180)}Z`;

function Saying({ s, clip }: { s: Slogan; clip?: string }) {
  const rows = lines(s.term);
  const longest = Math.max(...rows.map((r) => r.length));
  const size = Math.min(rows.length === 1 ? 27 : 20, 150 / (longest * 0.56));
  const first = rows.length === 1 ? 124 : 112;
  const lang = s.language === "Twi" || s.language === "Fante" ? "ak" : s.language === "Ga" ? "gaa" : s.language === "Hausa" ? "ha" : s.language === "Ewe" ? "ee" : "en";
  return (
    <g lang={lang} clipPath={clip ? `url(#${clip})` : undefined} fontSize={size}>
      {rows.map((r, i) => (
        <g key={i}>
          <text x="201.500" y={first + i * size * 1.1 + 1.5} className="tv-words tv-shade">
            {r}
          </text>
          <text x="200" y={first + i * size * 1.1} className="tv-words">
            {r}
          </text>
        </g>
      ))}
    </g>
  );
}

/**
 * The back of a trotro, drawn as the vans are seen from the next seat in the queue, with a saying lettered across the
 * rear window. Every few seconds the wiper crosses the glass, and the saying it leaves behind is the next one. Choosing
 * a saying from the list sends the wiper across for that one.
 */
export function TrotroBack({ slogans }: { slogans: Slogan[] }) {
  const [at, setAt] = useState(0);
  const [from, setFrom] = useState<number | null>(null);
  const [held, setHeld] = useState(false);
  const [still, setStill] = useState(true);
  const id = useId().replace(/:/g, "");
  const arm = useRef<SVGGElement>(null);
  const on = useRef<SVGPathElement>(null);
  const off = useRef<SVGPathElement>(null);
  const go = (next: number) => {
    if (next === at) return;
    if (!still) setFrom(at);
    setAt(next);
  };
  useEffect(() => setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  useEffect(() => {
    if (held || still) return;
    const t = setTimeout(() => {
      if (!document.hidden) go((at + 1) % slogans.length);
    }, 4600);
    return () => clearTimeout(t);
  });
  useLayoutEffect(() => {
    if (from === null) return;
    let raf = 0;
    const start = performance.now();
    let done = false;
    const tick = (now: number) => {
      const t = now - start;
      let deg: number;
      if (t < SWEEP) {
        deg = 180 * ease(t / SWEEP);
        on.current?.setAttribute("d", swept(deg));
        off.current?.setAttribute("d", unswept(deg));
      } else {
        if (!done) {
          done = true;
          setFrom(null);
        }
        deg = 180 * (1 - ease(Math.min(1, (t - SWEEP) / BACK)));
      }
      arm.current?.setAttribute("transform", `rotate(${deg.toFixed(2)} ${PIVOT.x} ${PIVOT.y})`);
      if (t < SWEEP + BACK) raf = requestAnimationFrame(tick);
    };
    on.current?.setAttribute("d", swept(0));
    off.current?.setAttribute("d", unswept(0));
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      arm.current?.setAttribute("transform", "");
    };
  }, [from, at]);
  const s = slogans[at];
  return (
    <div className="trotro" onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)} onPointerLeave={() => setHeld(false)}>
      <svg viewBox="0 0 400 360" className="trotro-van" role="img" aria-label={`The back of a trotro with ${s.term} on the rear window`}>
        <defs>
          <clipPath id={`${id}on`}>
            <path ref={on} d={swept(0)} />
          </clipPath>
          <clipPath id={`${id}off`}>
            <path ref={off} d={unswept(0)} />
          </clipPath>
          <clipPath id={`${id}glass`}>
            <rect x="70" y="58" width="260" height="90" rx="10" />
          </clipPath>
        </defs>
        <ellipse cx="200" cy="336" rx="186" ry="9" className="tv-shadow" />
        {/* Loads on the roof rack, tied down with rope. */}
        <path d="M84 40V22h232v18M84 22h232M132 22v18M200 22v18M268 22v18" className="tv-line" />
        <path d="M100 22q0-16 14-16h64q12 0 12 16zM214 22q0-11 10-11h50q10 0 10 11z" className="tv-load" />
        <path d="M128 6l8 16M160 6l-6 16M236 11l6 11M262 11l-6 11" className="tv-line tv-thin" />
        <path d="M66 290v34q0 6 6 6h30q6 0 6-6v-34M292 290v34q0 6 6 6h30q6 0 6-6v-34" className="tv-tyre" />
        <path d="M34 74q0-34 34-34h264q34 0 34 34v204q0 14-14 14H48q-14 0-14-14z" className="tv-shell" />
        <rect x="70" y="58" width="260" height="90" rx="10" className="tv-glass" />
        <g clipPath={`url(#${id}glass)`}>
          <path d="M108 58 84 112M150 58l-40 90M306 58l-20 44" className="tv-shine" />
          {from !== null ? <Saying key={`off${from}`} s={slogans[from]} clip={`${id}off`} /> : null}
          <Saying key={`on${at}`} s={s} clip={from !== null ? `${id}on` : undefined} />
        </g>
        <g ref={arm} className="tv-wiper">
          <path d="M200 150H140" className="tv-arm" />
          <path d="M194 150H107" className="tv-blade" />
          <circle cx="200" cy="150" r="5" className="tv-pivot" />
        </g>
        <path d="M200 156v136" className="tv-line tv-thin" />
        <rect x="184" y="166" width="32" height="5" rx="2.5" className="tv-line" />
        <rect x="42" y="178" width="16" height="56" rx="4" className="tv-lamp" />
        <rect x="342" y="178" width="16" height="56" rx="4" className="tv-lamp" />
        <rect x="42" y="236" width="16" height="9" rx="3" className="tv-amber" />
        <rect x="342" y="236" width="16" height="9" rx="3" className="tv-amber" />
        <path d="M34 258h332" className="tv-band" />
        <rect x="160" y="264" width="80" height="22" rx="3" className="tv-plate" />
        <text x="200" y="279.500" className="tv-plate-text">
          GW 2417-19
        </text>
        <rect x="22" y="288" width="356" height="16" rx="5" className="tv-bumper" />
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
