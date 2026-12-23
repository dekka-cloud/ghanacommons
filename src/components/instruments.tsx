"use client";

import Link from "next/link";
import { surface, swell } from "@/lib/wave";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { GEO } from "@/lib/geo";
import { petals, WHEEL } from "@/lib/wheel";
import { GHANA_MARK } from "@/lib/mark";
import {
  getServerState,
  getState,
  setTempo,
  subscribe,
  toggle,
  toggleMute,
  type Playable,
  type PlayableTrack,
} from "@/lib/player";

/** Rounds a coordinate so the server and the browser print the same number. */
const f = (n: number) => Math.round(n * 100) / 100;

/* ------------------------------------------------------------------ map */

export interface MapRegion {
  id: string;
  name: string;
  capital: string;
  href: string;
}
export type PlaceKind =
  | "fort"
  | "mosque"
  | "shrine"
  | "palace"
  | "church"
  | "wall"
  | "village"
  | "grove"
  | "site"
  | "market"
  | "craft"
  | "night"
  | "gallery"
  | "school"
  | "clinic"
  | "bank"
  | "beach"
  | "hotel"
  | "office";

/** Each kind of place drawn after the buildings themselves, on a 24 by 24 grid and standing on the line y = 21. `d` is the body, and `hi` is the one detail picked out in colour. */
export const PLACE_KINDS: Record<
  PlaceKind,
  { label: string; one: string; d: string; hi?: string }
> = {
  // A coastal fort: battered corner bastions, a crenellated keep, an arched sea gate and a flag.
  fort: {
    label: "Forts and castles",
    one: "Fort",
    d: "M1.5 21 3 11h4v2.5h2V6h1.2v1.3h1.2V6h1.2v1.3h1.2V6H15v7.5h2V11h4l1.5 10h-8v-3.5a2.5 2.5 0 0 0-5 0V21z",
    hi: "M11.7 6V1.3h.6v.3l3.4 1.4-3.4 1.4V6z",
  },
  // A mud mosque of the north: two tapering towers, pinnacled buttresses, and the timber poles that stick out of the walls.
  mosque: {
    label: "Mosques",
    one: "Mosque",
    d: "M2 21v-7l1-2.5 1 2.5h.8L7 3l2.2 11h.8l1-2.5 1 2.5 1-2.5 1 2.5h.9L17 6l2.1 8h.9l1-2.5 1 2.5v7h-8.5v-3a1.5 1.5 0 0 0-3 0v3z",
    hi: "M5 6.6h4v.8H5zM4.3 9.8h5.4v.8H4.3zM15.3 8.6h3.4v.8h-3.400zM14.7 11.200h4.6v.8h-4.600z",
  },
  // An Asante shrine house: a steep thatched roof, an open front between pillars, and the polished red plinth.
  shrine: {
    label: "Shrines",
    one: "Shrine",
    d: "M2.3 12.2 7.2 3.500h9.600l4.9 8.700zM4.5 13.200h15v5.300h-15zM7 14.700v3.800h3.200v-3.800zM13.8 14.700v3.800H17v-3.800z",
    hi: "M3 19.200h18V21H3z",
  },
  // A chief's stool, which is the seat of office a palace is built around.
  palace: {
    label: "Palaces",
    one: "Palace",
    d: "M2.5 5.500c2 3.3 5.3 4.8 9.5 4.800s7.5-1.5 9.5-4.800l-.9 5.300c-2.2 1.7-5.2 2.5-8.6 2.500s-6.4-.8-8.6-2.500zM9 13.800h6v4.400H9zM12 14.600a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.800zM4.8 12.300h1.700v5.900H4.800zM17.5 12.300h1.700v5.900h-1.700z",
    hi: "M3.5 18.700h17V21h-17z",
  },
  // A mission church: a bell tower with a pyramid cap beside a long nave.
  church: {
    label: "Churches",
    one: "Church",
    d: "M4 21V8l2.5-4.500L9 8v2l2-2.500h9L22 12v9h-6.500v-3.500a1.5 1.5 0 0 0-3 0V21zM5.8 10.500v3h1.400v-3z",
    hi: "M6.2.5h.6v1.100h1v.6h-1v1.500h-.6V2.200h-1v-.6h1z",
  },
  // An earth wall raised against slave raiders, with its gateway.
  wall: {
    label: "Defence walls",
    one: "Defence wall",
    d: "M1.5 21v-6.500c1.2-1 2.3-1.3 3.5-1.2 1.5.1 2.3.9 3.8.9s2.3-1.2 3.7-1.2 2.2 1.1 3.7 1.1 2.3-.9 3.8-.900c1 0 1.8.4 2.5 1V21h-7v-3.800h-5.500V21z",
    hi: "M8.5 16.200h7v1h-7z",
  },
  // A round thatched house beside a flat-roofed painted compound.
  village: {
    label: "Villages and craft towns",
    one: "Village",
    d: "M7.5 4.500l6 8h-12zM3.5 13.500h8V21H9v-4H6v4H3.500zM14 10h8.500v11H14zM16 12.500v2.500h2v-2.500z",
    hi: "M14 17.200h8.500v1.100H14z",
  },
  // A baobab, the tree most sacred groves are known by.
  grove: {
    label: "Groves, ponds and hills",
    one: "Sacred place",
    d: "M12 2a5 5 0 0 1 4.8 3.600A4.2 4.2 0 0 1 18 13.500H6a4.2 4.2 0 0 1 1.2-7.900A5 5 0 0 1 12 2zM10.7 14.500h2.600L14.5 21h-5z",
  },
  // A trader's stall: a wide umbrella over a table, with a basin of goods on each side.
  market: {
    label: "Markets",
    one: "Market",
    d: "M2.5 9.500a9.500 5 0 0 1 19 0zM11.300 9.500h1.400v6.500h-1.400zM3.500 16h17v1.600h-17zM4.700 17.600h1.400V21H4.700zM17.900 17.600h1.400V21h-1.400z",
    hi: "M5 13h4.600l-.7 3H5.700zM14.400 13H19l-.7 3h-3.200z",
  },
  // The same stall with strings of beads and cloth hung from the umbrella.
  craft: {
    label: "Bead and cloth markets",
    one: "Bead and cloth market",
    d: "M2.5 9.500a9.500 5 0 0 1 19 0zM11.300 9.500h1.400v6.500h-1.400zM3.500 16h17v1.600h-17zM4.700 17.600h1.400V21H4.700zM17.900 17.600h1.400V21h-1.400z",
    hi: "M5.200 10h1.200v1.600H5.200zM5.200 12.200h1.200v1.600H5.200zM17.600 10h1.200v1.600h-1.200zM17.600 12.200h1.200v1.600h-1.200zM8 13.400h3v2.600H8zM13 13.400h3v2.600h-3z",
  },
  // A stall after dark, with its lamp hanging from the umbrella's edge.
  night: {
    label: "Night markets",
    one: "Night market",
    d: "M2.5 9.500a9.500 5 0 0 1 19 0zM11.300 9.500h1.400v6.500h-1.400zM3.500 16h17v1.600h-17zM4.700 17.600h1.400V21H4.700zM17.900 17.600h1.400V21h-1.400z",
    hi: "M18.300 9.500h.6v1.300h-.6zM18.600 10.800a1.600 1.600 0 1 1 0 3.200 1.600 1.600 0 0 1 0-3.200z",
  },
  // A framed picture hung on a wall, on its cord.
  gallery: {
    label: "Galleries and studios",
    one: "Gallery",
    d: "M12 2.500 6.500 8h1.700L12 4.200 15.800 8h1.700zM3 8.500h18V21H3zM5 10.500v8.500h14v-8.500z",
    hi: "M7 17.500l3.500-4.500 2.500 3 1.800-2 2.700 3.500z",
  },
  // A classroom block under a pitched roof, with its windows and an open door.
  school: {
    label: "Schools",
    one: "School",
    d: "M1.5 11.200 12 4.500l10.500 6.700v1.300h-21zM3 13.500h18V21h-7.200v-4.300H10.200V21H3zM4.800 15v2.300h2.600V15zM16.600 15v2.300h2.600V15z",
    hi: "M11.400 1h1.200v3.600h-1.200z",
  },
  // A low health post with the cross raised above its roof.
  clinic: {
    label: "Hospitals and clinics",
    one: "Health facility",
    d: "M3 10.500h18V21h-7v-3.500h-4V21H3zM5 12.500V15h2.500v-2.500zM16.500 12.500V15H19v-2.500z",
    hi: "M10.800 1.800h2.400v2.600h2.600v2.400h-2.600v2.600h-2.400V6.800H8.200V4.400h2.600z",
  },
  // A banking hall: a pediment on four columns.
  bank: {
    label: "Banks",
    one: "Bank",
    d: "M12 2 22 7.500v1.400H2V7.500zM3.500 10h17v1.300h-17zM4.500 12h2.300v6.200H4.500zM9 12h2.300v6.200H9zM12.700 12H15v6.200h-2.300zM17.200 12h2.300v6.200h-2.300z",
    hi: "M2.500 19h19v2h-19z",
  },
  // A coconut palm leaning over the water.
  beach: {
    label: "Beaches",
    one: "Beach",
    d: "M10.800 19.500c.2-3.800.9-7.600 2.400-11.200l1.400.4c-1.300 3.500-1.900 7.100-2.100 10.800zM14 8.400C11.600 5.900 8 5.400 5.300 6.800c2.800-.1 5.500.8 7.800 2.500zM14 8.400c.8-3.200 3.600-5.300 6.800-5.500-2.500 1-4.300 3.200-5.200 5.900zM14.300 8.300c3-.8 6.200.3 7.800 2.700-2.300-1.200-5-1.500-7.500-.8zM13.800 8.700c-2.600.4-4.700 2.300-5.400 4.800 1.400-1.900 3.400-3.200 5.700-3.600z",
    hi: "M1.500 19.300c1.700-1 3.300-1 5 0s3.300 1 5 0 3.300-1 5 0 3.300 1 5 0.400V21h-20z",
  },
  // A hotel block of four floors, its windows in rows.
  hotel: {
    label: "Places to stay",
    one: "Hotel",
    d: "M5 3.500h14V21h-5v-3.500h-4V21H5zM7.300 5.800v2h2v-2zM11 5.800v2h2v-2zM14.700 5.800v2h2v-2zM7.300 9.700v2h2v-2zM11 9.700v2h2v-2zM14.700 9.700v2h2v-2zM7.300 13.600v2h2v-2zM14.700 13.600v2h2v-2z",
    hi: "M3.500 1.500h17v1.300h-17z",
  },
  // A public office with the flag over its door.
  office: {
    label: "Public services",
    one: "Public office",
    d: "M3 9h18v12h-7v-3.500h-4V21H3zM5 11v2.500h2.500V11zM16.500 11v2.500H19V11zM10.700 11v2.500h2.600V11z",
    hi: "M11.400 1h1.200v8h-1.200zM12.600 1.300l4.200 1.500-4.200 1.500z",
  },
  // A memorial stone on its steps.
  site: {
    label: "Historic sites",
    one: "Historic site",
    d: "M12 1.5 14 4.500l.9 11.500H9.100L10 4.500zM7 17h10v1.600H7z",
    hi: "M5 19.400h14V21H5z",
  },
};

export function Picto({
  kind,
  size = 20,
  className = "",
}: {
  kind: PlaceKind;
  size?: number;
  className?: string;
}) {
  const k = PLACE_KINDS[kind];
  return (
    <svg
      viewBox="0 -0.5 24 22.5"
      width={size}
      height={size}
      className={`picto ${className}`}
      aria-hidden="true"
    >
      <path d={k.d} fillRule="evenodd" />
      {k.hi ? <path className="hi" d={k.hi} /> : null}
    </svg>
  );
}

export interface MapPin {
  id: string;
  x: number;
  y: number;
  /** Where the place really is, when its mark has been nudged clear of a neighbour. */
  at?: { x: number; y: number };
  kind: PlaceKind;
  name: string;
  town: string;
  label: string;
  href?: string;
}

export function GhanaMap({
  regions,
  on,
  lit = [],
  pins = [],
  pinOn,
  pinScale = 1,
  kind = null,
  only,
  onRegion,
  onPick,
  names = false,
  onPin,
  linked = true,
  label = "Map of Ghana's sixteen regions",
  className = "",
  style,
}: {
  regions: MapRegion[];
  on?: string | null;
  lit?: string[];
  pins?: MapPin[];
  pinOn?: string | null;
  /** How large the place marks are drawn: 1 suits a map about 480px wide. */
  pinScale?: number;
  /** Show marks of one kind and fade the rest. */
  kind?: PlaceKind | null;
  /** When given, only these places keep their marks at full strength. */
  only?: Set<string>;
  onRegion?: (id: string | null) => void;
  /** Makes each region a button that chooses it. Used where the map filters a list and does not link anywhere. */
  onPick?: (id: string) => void;
  /** Write each region's name on it. */
  names?: boolean;
  onPin?: (id: string | null) => void;
  linked?: boolean;
  label?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      viewBox={GEO.viewBox}
      className={`map ${className}`}
      style={style}
      role="group"
      aria-label={label}
      onPointerLeave={() => onRegion?.(null)}
    >
      {regions.map((r) => {
        const shape = GEO.regions[r.id];
        if (!shape) return null;
        const path = (
          <path
            d={shape.d}
            className={`region${on === r.id ? " on" : ""}${lit.includes(r.id) ? " lit" : ""}`}
            onPointerEnter={() => onRegion?.(r.id)}
          />
        );
        return linked ? (
          <Link
            key={r.id}
            href={r.href}
            aria-label={`${r.name}, capital ${r.capital}`}
            onFocus={() => onRegion?.(r.id)}
            onBlur={() => onRegion?.(null)}
          >
            {path}
          </Link>
        ) : onPick ? (
          <g
            key={r.id}
            role="button"
            tabIndex={0}
            aria-pressed={on === r.id}
            aria-label={r.name}
            className="pickable"
            onClick={() => onPick(r.id)}
            onFocus={() => onRegion?.(r.id)}
            onBlur={() => onRegion?.(null)}
            onKeyDown={(e) => {
              if (e.key !== "Enter" && e.key !== " ") return;
              e.preventDefault();
              onPick(r.id);
            }}
          >
            {path}
          </g>
        ) : (
          <g key={r.id}>{path}</g>
        );
      })}
      <path d={GEO.lake.d} className="lake" />
      {names
        ? regions.map((r) => {
            const shape = GEO.regions[r.id];
            if (!shape) return null;
            const words = r.name.replace(/ Region$/, "").split(" ");
            // Two-word names stand on two lines so they fit inside their region.
            const lines =
              words.length > 1
                ? [words.slice(0, -1).join(" "), words[words.length - 1]]
                : words;
            return (
              <text
                key={r.id}
                className={`region-name${on === r.id ? " on" : ""}${lit.includes(r.id) ? " lit" : ""}`}
                x={f(shape.center[0])}
                y={f(shape.center[1] - (lines.length - 1) * 8)}
                textAnchor="middle"
                aria-hidden="true"
              >
                {lines.map((line, i) => (
                  <tspan key={i} x={f(shape.center[0])} dy={i ? 17 : 0}>
                    {line}
                  </tspan>
                ))}
              </text>
            );
          })
        : null}
      {pins.map((p, i) => {
        const mark = (
          <g
            className={`pin${pinOn === p.id ? " on" : ""}${(kind && p.kind !== kind) || (only && !only.has(p.id)) ? " off" : ""}`}
            transform={`translate(${f(p.x)} ${f(p.y)})`}
            style={{ "--i": i, "--s": pinScale } as React.CSSProperties}
            onPointerEnter={() => onPin?.(p.id)}
          >
            <g className="pin-in">
              <path
                d={PLACE_KINDS[p.kind].d}
                fillRule="evenodd"
                transform="translate(-12 -21)"
              />
              {PLACE_KINDS[p.kind].hi ? (
                <path
                  className="hi"
                  d={PLACE_KINDS[p.kind].hi}
                  transform="translate(-12 -21)"
                />
              ) : null}
            </g>
            <circle
              r={f(12 * pinScale)}
              cy={f(-9 * pinScale)}
              className="hit"
            />
          </g>
        );
        return p.href ? (
          <Link key={p.id} href={p.href} tabIndex={-1} aria-hidden="true">
            {mark}
          </Link>
        ) : (
          <g key={p.id}>{mark}</g>
        );
      })}
      {/* The chosen place is drawn again on top, larger and in colour, with its name beside it. */}
      {pins
        .filter((p) => p.id === pinOn)
        .map((p) => {
          const left = p.x > GEO.width * 0.5;
          return (
            <g
              key={p.id}
              className="pin top"
              aria-hidden="true"
              style={{ "--s": pinScale } as React.CSSProperties}
            >
              <g transform={`translate(${f(p.x)} ${f(p.y)})`}>
                <g className="pin-in">
                  <path
                    d={PLACE_KINDS[p.kind].d}
                    fillRule="evenodd"
                    transform="translate(-12 -21)"
                  />
                  {PLACE_KINDS[p.kind].hi ? (
                    <path
                      className="hi"
                      d={PLACE_KINDS[p.kind].hi}
                      transform="translate(-12 -21)"
                    />
                  ) : null}
                </g>
              </g>
              <text
                className="pin-label"
                x={f(p.x + (left ? -24 : 24) * pinScale)}
                y={f(p.y - 12 * pinScale)}
                textAnchor={left ? "end" : "start"}
                style={{ fontSize: f(Math.max(20, 15 * pinScale)) }}
              >
                {p.name}
              </text>
            </g>
          );
        })}
    </svg>
  );
}

export function MapCredit() {
  return (
    <p className="t-small t-mute">
      Region borders from{" "}
      <a className="link" href={GEO.source.regions.url} rel="noreferrer">
        geoBoundaries
      </a>{" "}
      and OpenStreetMap contributors, {GEO.source.regions.license}. Lake Volta
      from Natural Earth.
    </p>
  );
}

/* ---------------------------------------------------------------- audio */

export function usePlayer() {
  return useSyncExternalStore(subscribe, getState, getServerState);
}

export function PlayButton({
  playable,
  name,
  className = "",
  style,
}: {
  playable: Playable;
  name: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const state = usePlayer();
  const playing = state.id === playable.id;
  return (
    <button
      type="button"
      className={`play ${className}`}
      style={style}
      aria-pressed={playing}
      aria-label={playing ? `Stop ${name}` : `Play ${name}`}
      onClick={() => toggle(playable, { name })}
    >
      <svg viewBox="0 0 10 10" aria-hidden="true">
        {playing ? (
          <path d="M1.5 1h2.6v8H1.5zM5.9 1h2.6v8H5.9z" />
        ) : (
          <path d="M2.2 0.6 9.4 5 2.2 9.4z" />
        )}
      </svg>
    </button>
  );
}

/** Where the pulse is and how lately each part struck, kept between frames so the water moves smoothly from one pulse to the next. */
interface Beat {
  step: number;
  at: number;
  seconds: number;
}

/**
 * Parts of a rhythm as moving water on a canvas: one ribbon for each part, swelling where it strikes. It drifts on its
 * own when nothing plays. While the rhythm plays, each ribbon lifts on its strikes and what has been played takes colour.
 */
function Flow({
  parts,
  step,
  seconds,
  faint = false,
  className = "",
  style,
}: {
  parts: Array<{ steps: number[]; role: PlayableTrack["role"]; seed: number }>;
  step: number;
  seconds: number;
  faint?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  const box = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const beat = useRef<Beat>({ step: -1, at: 0, seconds: 1 });
  const key = parts
    .map((x) => `${x.role}${x.steps.join("")}${x.seed}`)
    .join("|");
  const hills = useMemo(
    () => parts.map((x) => swell(x.steps, x.role, 110)),
    [key],
  ); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    beat.current = { step, at: performance.now(), seconds };
  }, [step, seconds]);

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!el || !cv || !ctx) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let seen = true;
    let ink = "#000";
    let accent = "#000";
    let read = 0;
    let w = 0;
    let h = 0;
    const size = () => {
      const scale = Math.min(2, window.devicePixelRatio || 1);
      w = el.clientWidth;
      h = el.clientHeight;
      cv.width = Math.max(1, Math.round(w * scale));
      cv.height = Math.max(1, Math.round(h * scale));
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    };
    const trace = (values: number[], move: boolean, back = false) => {
      const cols = values.length - 1;
      const y = (i: number) => h / 2 + (values[i] * h) / 2;
      const x = (i: number) => (i / cols) * w;
      const order = back
        ? Array.from({ length: cols + 1 }, (_, i) => cols - i)
        : Array.from({ length: cols + 1 }, (_, i) => i);
      if (move) ctx.moveTo(x(order[0]), y(order[0]));
      else ctx.lineTo(x(order[0]), y(order[0]));
      for (let k = 1; k < cols; k++)
        ctx.quadraticCurveTo(
          x(order[k]),
          y(order[k]),
          (x(order[k]) + x(order[k + 1])) / 2,
          (y(order[k]) + y(order[k + 1])) / 2,
        );
      ctx.lineTo(x(order[cols]), y(order[cols]));
    };
    const draw = (now: number) => {
      if (now - read > 900 || !read) {
        const cs = getComputedStyle(el);
        ink = cs.color;
        accent = cs.getPropertyValue("--accent").trim() || ink;
        read = now;
      }
      const t = calm.matches ? 3.2 : now / 1000;
      const b = beat.current;
      const playing = b.step >= 0;
      const n = parts[0]?.steps.length ?? 1;
      const part = playing ? Math.min(1, (now - b.at) / (b.seconds * 1000)) : 0;
      const head = playing ? ((b.step + part) % n) / n : -1;
      ctx.clearRect(0, 0, w, h);
      // What has been played is drawn in the collection's colour, and the rest in ink.
      let paint: string | CanvasGradient = ink;
      if (playing) {
        const g = ctx.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, accent);
        g.addColorStop(Math.max(0, head - 0.012), accent);
        g.addColorStop(Math.min(1, head + 0.012), ink);
        g.addColorStop(1, ink);
        paint = g;
      }
      const one = parts.length === 1;
      parts.forEach((x, i) => {
        let energy = 0.2 + 0.08 * Math.sin(t * 0.7 + x.seed);
        if (playing) {
          let back = 0;
          while (back < n && !x.steps[(((b.step - back) % n) + n) % n]) back++;
          energy = back < n ? Math.exp(-((back + part) * b.seconds) / 0.42) : 0;
        }
        const s = surface(hills[i], x.seed, t, energy, head);
        ctx.beginPath();
        trace(s.top, true);
        trace(s.bottom, false, true);
        ctx.closePath();
        ctx.fillStyle = paint;
        ctx.globalAlpha = (one ? 0.13 : 0.085) * (faint ? 0.4 : 1);
        ctx.fill();
        ctx.strokeStyle = paint;
        ctx.lineWidth = h < 30 ? 0.9 : 1.15;
        [s.top, s.bottom, ...s.inner].forEach((line, k) => {
          ctx.beginPath();
          trace(line, true);
          ctx.globalAlpha = (k > 1 ? 0.2 : one ? 0.8 : 0.5) * (faint ? 0.3 : 1);
          ctx.stroke();
        });
      });
      // Both ends run out into the page.
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "destination-in";
      const fade = ctx.createLinearGradient(0, 0, w, 0);
      fade.addColorStop(0, "rgb(0 0 0 / 0)");
      fade.addColorStop(0.07, "#000");
      fade.addColorStop(0.93, "#000");
      fade.addColorStop(1, "rgb(0 0 0 / 0)");
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";
    };
    const loop = (now: number) => {
      draw(now);
      frame =
        seen && !(calm.matches && beat.current.step < 0)
          ? requestAnimationFrame(loop)
          : 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(loop);
    };
    size();
    wake();
    const resized = new ResizeObserver(() => {
      size();
      draw(performance.now());
    });
    resized.observe(el);
    const watched = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (seen) wake();
    });
    watched.observe(el);
    const themed = new MutationObserver(() => {
      read = 0;
      wake();
    });
    themed.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    calm.addEventListener("change", wake);
    el.addEventListener("flow:wake", wake);
    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
      watched.disconnect();
      themed.disconnect();
      calm.removeEventListener("change", wake);
      el.removeEventListener("flow:wake", wake);
    };
  }, [hills, parts.length, faint]); // eslint-disable-line react-hooks/exhaustive-deps

  // With motion turned down the water stands still, and is drawn again only when the pulse moves.
  useEffect(() => {
    box.current?.dispatchEvent(new Event("flow:wake"));
  }, [step, faint]);

  return (
    <span
      ref={box}
      className={`wave ${className}`}
      style={style}
      aria-hidden="true"
    >
      <canvas ref={canvas} />
    </span>
  );
}

/** The waveform of a rhythm, with every part flowing over the others, or of one of its parts. */
export function Wave({
  playable,
  track,
  className = "",
  style,
}: {
  playable: Playable;
  track?: number;
  per?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const state = usePlayer();
  const playing = state.id === playable.id;
  const group = playable.meter === "12/8" ? 3 : 4;
  const muted = playing ? state.muted : [];
  const parts = playable.tracks
    .map((t, i) => ({ steps: t.steps, role: t.role, seed: i + 1 }))
    .filter((_, i) => (track === undefined ? !muted.includes(i) : i === track));
  return (
    <Flow
      parts={parts}
      step={playing ? state.step : -1}
      seconds={60 / (playing ? state.bpm : playable.bpm) / group}
      className={className}
      style={style}
    />
  );
}

export interface GridRhythm extends Playable {
  name: string;
  tracks: Array<
    Playable["tracks"][number] & { instrument: string; localName: string }
  >;
}

const sentence = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

/** What a part plays, in words, for people who cannot see its waveform. */
function spoken(steps: number[], group: number): string {
  const hits = steps.flatMap((level, i) =>
    level ? [`${i + 1}${level === 2 ? " accented" : ""}`] : [],
  );
  return hits.length
    ? `strikes on pulses ${hits.join(", ")} of ${steps.length}, counted in ${steps.length / group} beats of ${group}`
    : "rests through the cycle";
}

/**
 * The ensemble as tracks of sound: one waveform for each instrument across a single cycle,
 * filling with colour as the cycle plays. A part's name silences it.
 */
export function Score({ rhythm }: { rhythm: GridRhythm }) {
  const state = usePlayer();
  const playing = state.id === rhythm.id;
  const [silent, setSilent] = useState<number[]>([]);
  const [tempo, setLocalTempo] = useState(rhythm.bpm);

  const n = rhythm.stepCount;
  const group = rhythm.meter === "12/8" ? 3 : 4;
  const muted = playing ? state.muted : silent;
  const bpm = playing ? state.bpm : tempo;

  const flip = (t: number) => {
    setSilent(muted.includes(t) ? muted.filter((i) => i !== t) : [...muted, t]);
    if (playing) toggleMute(t);
  };

  return (
    <div className="score">
      <div className="score-main">
        <ol className="parts" aria-label={`The parts of ${rhythm.name}`}>
          {rhythm.tracks.map((track, t) => (
            <li key={track.localName}>
              <button
                type="button"
                aria-pressed={!muted.includes(t)}
                onClick={() => flip(t)}
              >
                <span className="who">{track.localName}</span>
                <small>{sentence(track.instrument)}</small>
                <span className="sr-only">, {spoken(track.steps, group)}</span>
              </button>
            </li>
          ))}
        </ol>
        <div className="lanes" aria-hidden="true">
          <div className="tracks">
            {rhythm.tracks.map((track, t) => (
              <Flow
                key={t}
                parts={[{ steps: track.steps, role: track.role, seed: t + 1 }]}
                step={playing ? state.step : -1}
                seconds={60 / bpm / group}
                faint={muted.includes(t)}
              />
            ))}
          </div>
          <div
            className="counts"
            style={{
              gridTemplateColumns: `repeat(${n / group}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: n / group }, (_, i) => (
              <span key={i}>{i + 1}</span>
            ))}
          </div>
        </div>
      </div>
      <div className="score-controls">
        <button
          type="button"
          className="play"
          aria-pressed={playing}
          aria-label={playing ? `Stop ${rhythm.name}` : `Play ${rhythm.name}`}
          onClick={() => toggle(rhythm, { muted: silent, bpm: tempo })}
        >
          <svg viewBox="0 0 10 10" aria-hidden="true">
            {playing ? (
              <path d="M1.5 1h2.6v8H1.5zM5.9 1h2.6v8H5.9z" />
            ) : (
              <path d="M2.2 0.6 9.4 5 2.2 9.4z" />
            )}
          </svg>
        </button>
        <label className="tempo">
          <span className="t-mute">Tempo</span>
          <input
            type="range"
            className="slim"
            min={60}
            max={180}
            value={bpm}
            onChange={(e) => {
              setLocalTempo(Number(e.target.value));
              if (playing) setTempo(Number(e.target.value));
            }}
            aria-valuetext={`${bpm} beats a minute`}
          />
          <span style={{ fontVariantNumeric: "tabular-nums" }}>
            {bpm} beats a minute
          </span>
        </label>
        <p className="t-small t-mute desk">
          Each row is the sound of one instrument through a single cycle, and
          the numbers under them count its beats. Press a part&rsquo;s name to
          silence it and hear what the others are doing. The sounds are made in
          your browser and stand in for the real instruments.
        </p>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- year */

const SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** The year as a wheel. Each month is a petal that reaches further the more festivals are held in it, with the number written at its tip, and the chosen month is named in the middle. */
export function YearWheel({
  counts,
  on,
  now,
  onMonth,
}: {
  counts: number[];
  on: number;
  now: number;
  onMonth: (month: number) => void;
}) {
  const [near, setNear] = useState<number | null>(null);
  const ring = useMemo(() => petals(counts), [counts]);
  const shown = near ?? on;
  const half = WHEEL.size / 2 + 6;
  const key = (e: React.KeyboardEvent, m: number) => {
    const to =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? m + 1
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? m - 1
          : null;
    if (to === null) return;
    e.preventDefault();
    const next = (to + 12) % 12;
    onMonth(next);
    (
      e.currentTarget.parentElement?.querySelector(
        `[data-m="${next}"]`,
      ) as HTMLElement | null
    )?.focus();
  };
  return (
    <div className="wheel">
      <svg
        viewBox={`${-half} ${-half} ${half * 2} ${half * 2}`}
        role="group"
        aria-label="Festivals in each month of the year"
        onPointerLeave={() => setNear(null)}
      >
        {ring.map((p) => (
          <g
            key={p.month}
            data-m={p.month}
            role="button"
            tabIndex={on === p.month ? 0 : -1}
            aria-pressed={on === p.month}
            aria-label={`${MONTH_NAMES[p.month]}, ${p.count} ${p.count === 1 ? "festival" : "festivals"}${now === p.month ? ", this month" : ""}`}
            className={`petal${on === p.month ? " on" : ""}${near === p.month ? " near" : ""}${now === p.month ? " now" : ""}`}
            style={
              {
                "--m": p.month,
                "--ox": `${p.out[0]}px`,
                "--oy": `${p.out[1]}px`,
              } as React.CSSProperties
            }
            onClick={() => onMonth(p.month)}
            onPointerEnter={(e) =>
              e.pointerType === "mouse" && setNear(p.month)
            }
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onMonth(p.month);
              } else key(e, p.month);
            }}
          >
            <g className="lift">
              <path d={p.d} />
              {p.count ? (
                <text
                  className="n"
                  x={p.tip[0]}
                  y={p.tip[1]}
                  textAnchor="middle"
                  dominantBaseline="central"
                  aria-hidden="true"
                >
                  {p.count}
                </text>
              ) : null}
              <text
                className="m"
                x={p.name[0]}
                y={p.name[1]}
                textAnchor="middle"
                dominantBaseline="central"
                aria-hidden="true"
              >
                {SHORT[p.month]}
              </text>
            </g>
          </g>
        ))}
      </svg>
      <p className="hub" aria-hidden="true">
        <b key={shown}>{MONTH_NAMES[shown]}</b>
        <span>
          {counts[shown]} {counts[shown] === 1 ? "festival" : "festivals"}
        </span>
      </p>
    </div>
  );
}

/* ---------------------------------------------------------------- gloss */

/** A sentence set the way linguists gloss one: each word with its meaning underneath. */
export function Gloss({
  words,
  gloss,
  lang,
  className = "",
}: {
  words: string[];
  gloss: string[];
  lang?: string;
  className?: string;
}) {
  return (
    <span className={`gloss ${className}`}>
      {words.map((word, i) => (
        <span key={i} className="gl">
          <span lang={lang}>{word}</span>
          <small>{gloss[i]}</small>
        </span>
      ))}
    </span>
  );
}

/* -------------------------------------------------------------- stepper */

export function Stepper({
  index,
  count,
  onStep,
  noun,
}: {
  index: number;
  count: number;
  onStep: (i: number) => void;
  noun: string;
}) {
  return (
    <div className="stepper">
      <button
        type="button"
        className="round"
        aria-label={`Previous ${noun}`}
        onClick={() => onStep((index - 1 + count) % count)}
      >
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <path d="M7.5 2 3.5 6l4 4" />
        </svg>
      </button>
      <span aria-live="polite">
        {index + 1} of {count}
      </span>
      <button
        type="button"
        className="round"
        aria-label={`Next ${noun}`}
        onClick={() => onStep((index + 1) % count)}
      >
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <path d="M4.5 2l4 4-4 4" />
        </svg>
      </button>
    </div>
  );
}

/* ----------------------------------------------------------------- days */

const DAY_INITIALS = ["S", "M", "T", "W", "T", "F", "S"];
const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * A month of days where the weekday is the thing being chosen: picking a date slides a band
 * onto its weekday column, and a weekday letter chooses the column without a date.
 * Dates travel as "YYYY-MM-DD" strings, or "" when only a weekday is chosen.
 */
export function BirthCalendar({
  day,
  date,
  today,
  onPick,
}: {
  day: number;
  date: string;
  today: string;
  onPick: (day: number, date: string) => void;
}) {
  const start = (date || today).split("-").map(Number);
  const [view, setView] = useState({ y: start[0], m: start[1] - 1 });
  const [yearText, setYearText] = useState(String(start[0]));
  const grid = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const [y, m] = today.split("-").map(Number);
    setView({ y, m: m - 1 });
    setYearText(String(y));
  }, [today]);

  const first = new Date(view.y, view.m, 1);
  first.setFullYear(view.y);
  const offset = first.getDay();
  const length = new Date(view.y, view.m + 1, 0).getDate();
  const key = (d: number) => `${view.y}-${pad(view.m + 1)}-${pad(d)}`;
  const focusDay = date.startsWith(key(1).slice(0, 8))
    ? Number(date.slice(8))
    : today.startsWith(key(1).slice(0, 8))
      ? Number(today.slice(8))
      : 1;

  const move = (by: number) => {
    const next = new Date(view.y, view.m + by, 1);
    setView({ y: next.getFullYear(), m: next.getMonth() });
    setYearText(String(next.getFullYear()));
  };
  const choose = (d: number) => onPick((offset + d - 1) % 7, key(d));

  return (
    <div className="bcal">
      <div className="bcal-head">
        <label className="sel">
          <span className="sr-only">Month of birth</span>
          <select
            value={view.m}
            onChange={(e) => setView({ ...view, m: Number(e.target.value) })}
          >
            {MONTH_NAMES.map((name, i) => (
              <option key={name} value={i}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Year of birth</span>
          <input
            className="yr"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={4}
            autoComplete="off"
            value={yearText}
            onChange={(e) => {
              const text = e.target.value.replace(/\D/g, "").slice(0, 4);
              setYearText(text);
              if (text.length === 4 && Number(text) >= 1000)
                setView({ ...view, y: Number(text) });
            }}
            onBlur={() => setYearText(String(view.y))}
          />
        </label>
        <span className="stepper" style={{ marginLeft: "auto" }}>
          <button
            type="button"
            className="round"
            aria-label="Earlier month"
            onClick={() => move(-1)}
          >
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="M7.5 2 3.5 6l4 4" />
            </svg>
          </button>
          <button
            type="button"
            className="round"
            aria-label="Later month"
            onClick={() => move(1)}
          >
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="m4.5 2 4 4-4 4" />
            </svg>
          </button>
        </span>
      </div>
      <div
        className="bcal-grid"
        ref={grid}
        role="group"
        aria-label={`${MONTH_NAMES[view.m]} ${view.y}`}
        onKeyDown={(e) => {
          const step = {
            ArrowLeft: -1,
            ArrowRight: 1,
            ArrowUp: -7,
            ArrowDown: 7,
          }[e.key];
          const at = Number((e.target as HTMLElement).dataset.d);
          if (!step || !at) return;
          const to = at + step;
          if (to < 1 || to > length) return;
          e.preventDefault();
          grid.current?.querySelector<HTMLElement>(`[data-d="${to}"]`)?.focus();
        }}
      >
        <i
          className="band"
          style={{ left: `${(day / 7) * 100}%` }}
          aria-hidden="true"
        />
        {DAY_INITIALS.map((initial, d) => (
          <button
            key={d}
            type="button"
            className="wd"
            aria-pressed={day === d}
            aria-label={`Any ${DAY_NAMES[d]}`}
            onClick={() => onPick(d, "")}
          >
            {initial}
          </button>
        ))}
        {Array.from({ length }, (_, i) => i + 1).map((d) => {
          const weekday = (offset + d - 1) % 7;
          return (
            <button
              key={d}
              type="button"
              data-d={d}
              className={`dd${weekday === day ? " in" : ""}${key(d) === today ? " today" : ""}`}
              style={d === 1 ? { gridColumnStart: offset + 1 } : undefined}
              tabIndex={d === focusDay ? 0 : -1}
              aria-pressed={key(d) === date}
              aria-label={`${DAY_NAMES[weekday]} ${d} ${MONTH_NAMES[view.m]} ${view.y}${key(d) === today ? ", today" : ""}`}
              onClick={() => choose(d)}
            >
              {d}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- books */

export interface Spine {
  id: string;
  href: string;
  title: string;
  author: string;
  year: string;
  free: boolean;
  /** The shelf the book stands on. */
  subject: string;
  /** What is printed on the front: the year, a map of the regions the book is about, a letter of the language it describes, a banded jacket, a pasted label, or the title alone. */
  device: "year" | "map" | "letter" | "plain" | "band" | "label";
  glyph?: string;
  regions: string[];
  /** The colour of the cloth and its shade, and the book's size. See `look` in lib/cover. */
  hue: number;
  tone: number;
  tall: number;
  wide: number;
}

export const SHELVES: Array<{ name: string; short: string; hue: number }> = [
  { name: "Early accounts", short: "Early accounts", hue: 247 },
  { name: "History", short: "History", hue: 182 },
  { name: "Peoples and society", short: "Peoples", hue: 18 },
  { name: "Language and proverbs", short: "Language", hue: 313 },
  { name: "Stories and literature", short: "Stories", hue: 51 },
  { name: "Music and art", short: "Music and art", hue: 149 },
];

/** A book as its own cover. Every cover is set from the book's facts: the title, the author, and one thing in outline, which is the year for a history, the regions for a book about a place, or a letter for a grammar. */
export function Cover({
  book,
  className = "",
  style,
  still = false,
}: {
  book: Spine;
  className?: string;
  style?: React.CSSProperties;
  still?: boolean;
}) {
  const title = book.title.split(":")[0];
  const fit =
    title.length <= 14
      ? "xl"
      : title.length <= 30
        ? "l"
        : title.length <= 52
          ? "m"
          : "s";
  const face = (
    <>
      <span className="bk" aria-hidden="true">
        <i />
      </span>
      <span className="fr">
        <span className="in">
          {book.device !== "year" && <span className="yr">{book.year}</span>}
          <span className={`ti ${fit}`}>{title}</span>
          {book.device === "year" && (
            <span className="big" aria-hidden="true">
              {book.year}
            </span>
          )}
          {book.device === "letter" && (
            <span className="big glyph" aria-hidden="true">
              {book.glyph}
            </span>
          )}
          {book.device === "map" && (
            <svg className="mp" viewBox="-20 -20 727 1040" aria-hidden="true">
              <path className="o" d={GHANA_MARK} />
              <path className="k" d={GHANA_MARK} />
              {book.regions.map((r) => (
                <path key={r} className="f" d={GEO.regions[r]?.d} />
              ))}
            </svg>
          )}
          <span className="au">{book.author}</span>
        </span>
      </span>
    </>
  );
  const props = {
    className: `cover tone${book.tone} dev-${book.device} ${className}`,
    style: {
      "--h": book.hue,
      "--wd": book.wide,
      ...style,
    } as React.CSSProperties,
  };
  // On the book's own page the cover is a picture of the book and leads nowhere.
  if (still)
    return (
      <div {...props} role="img" aria-label={`The cover of ${book.title}`}>
        {face}
      </div>
    );
  return (
    <Link
      href={book.href}
      {...props}
      aria-label={`${book.title}, by ${book.author}, ${book.year}${book.free ? ", free to read online" : ""}`}
    >
      {face}
    </Link>
  );
}
