"use client";

import { geoDistance, geoGraticule10, geoOrthographic, geoPath } from "d3-geo";
import type { Feature, FeatureCollection, Geometry, MultiLineString } from "geojson";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { feature, mesh } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import { GLOBE_SCENES } from "@/lib/diaspora-art";
import { PenScene } from "./PenScene";

export type GlobeRecordView = { id: string; href: string; name: string; kind: string; era?: string; line: string };
export type GlobeSpotView = { key: string; name: string; country: string; iso: string; lat: number; lon: number; quiet?: boolean; records: GlobeRecordView[] };

const S = 600;
const R = 284;
const SPEED = 2; // degrees a second it drifts between stops
const REST = 4000; // how long it waits after a touch before drifting again
const TOUR = 6000; // how long it stays at each place when it shows them on its own
const TOUR_REST = 15000; // how long it leaves a reader alone after they choose a place
const GRATICULE = geoGraticule10();

type Geo = { land: Feature<Geometry> | FeatureCollection; borders: MultiLineString; byIso: Map<string, Feature<Geometry>[]> };

const shortest = (a: number, b: number) => ((((b - a) % 360) + 540) % 360) - 180;
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * The diaspora collection on a globe. A line runs from Accra to every place abroad that has records. Pointing at a
 * place, or at its name in the list under the globe, draws that place's picture beside the globe with its records.
 * While nobody is touching it, the globe goes from place to place on its own and draws each one; it can be dragged.
 */
export function DiasporaGlobe({ abroad, ghana }: { abroad: GlobeSpotView[]; ghana: GlobeSpotView }) {
  const router = useRouter();
  const spots = useMemo(() => [ghana, ...abroad], [ghana, abroad]);
  const [active, setActive] = useState<string | null>(null);
  const [chosen, setChosen] = useState(false);
  const shown = spots.find((s) => s.key === active) ?? ghana;

  const svg = useRef<SVGSVGElement>(null);
  const layer = useRef<Record<string, SVGPathElement | null>>({});
  const arcs = useRef<Record<string, SVGPathElement | null>>({});
  const dots = useRef<Record<string, SVGGElement | null>>({});
  const label = useRef<SVGTextElement>(null);
  const geo = useRef<Geo | null>(null);
  const rot = useRef<[number, number, number]>([40, -22, 0]);
  const tween = useRef<{ from: [number, number]; to: [number, number]; t0: number; dur: number } | null>(null);
  const hold = useRef({ until: 0, pointer: false, drag: false, visible: true, still: false });
  const activeRef = useRef<string | null>(null);
  const dirty = useRef(true);
  const panel = useRef<HTMLDivElement>(null);
  const tour = useRef({ next: 0, i: -1 });
  const step = useRef<() => void>(() => {});

  const draw = useCallback(() => {
    const proj = geoOrthographic().scale(R).translate([S / 2, S / 2]).rotate(rot.current).clipAngle(90).precision(0.6);
    const path = geoPath(proj);
    const center: [number, number] = [-rot.current[0], -rot.current[1]];
    const L = layer.current;
    L.grat?.setAttribute("d", path(GRATICULE) ?? "");
    const g = geo.current;
    if (g) {
      const land = path(g.land) ?? "";
      L.tint?.setAttribute("d", land);
      L.land?.setAttribute("d", land);
      L.borders?.setAttribute("d", path(g.borders) ?? "");
      const lit = abroad.flatMap((s) => g.byIso.get(s.iso) ?? []);
      L.lit?.setAttribute("d", path({ type: "FeatureCollection", features: lit }) ?? "");
      const on = spots.find((s) => s.key === activeRef.current);
      L.on?.setAttribute("d", on ? (path({ type: "FeatureCollection", features: g.byIso.get(on.iso) ?? [] }) ?? "") : "");
    }
    for (const s of abroad) {
      arcs.current[s.key]?.setAttribute("d", path({ type: "LineString", coordinates: [[ghana.lon, ghana.lat], [s.lon, s.lat]] }) ?? "");
    }
    for (const s of spots) {
      const el = dots.current[s.key];
      if (!el) continue;
      const seen = geoDistance([s.lon, s.lat], center) < Math.PI / 2 - 0.04;
      const [x, y] = proj([s.lon, s.lat]) ?? [0, 0];
      el.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      el.style.display = seen ? "" : "none";
      if (s.key === activeRef.current && label.current) {
        label.current.setAttribute("x", (x + (x > S * 0.7 ? -14 : 14)).toFixed(1));
        label.current.setAttribute("y", (y + 5).toFixed(1));
        label.current.setAttribute("text-anchor", x > S * 0.7 ? "end" : "start");
        label.current.style.display = seen ? "" : "none";
      }
    }
    if (!activeRef.current && label.current) label.current.style.display = "none";
  }, [abroad, ghana, spots]);

  // The map of the world comes in its own file, after the page, and is cut into land, borders and countries once.
  useEffect(() => {
    let off = false;
    import("world-atlas/countries-110m.json").then((m) => {
      if (off) return;
      const topo = (m.default ?? m) as unknown as Topology<{ countries: GeometryCollection; land: GeometryCollection }>;
      const countries = feature(topo, topo.objects.countries) as FeatureCollection;
      const byIso = new Map<string, Feature<Geometry>[]>();
      for (const f of countries.features) byIso.set(String(f.id), [...(byIso.get(String(f.id)) ?? []), f]);
      geo.current = { land: feature(topo, topo.objects.land), borders: mesh(topo, topo.objects.countries, (a, b) => a !== b), byIso };
      dirty.current = true;
    });
    return () => {
      off = true;
    };
  }, []);

  // One loop turns the globe, plays a turn towards a chosen place, and redraws only when something moved.
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    hold.current.still = still.matches;
    let last = 0;
    let frame = 0;
    const tick = (t: number) => {
      const dt = last ? Math.min(t - last, 64) / 1000 : 0;
      last = t;
      const h = hold.current;
      const tw = tween.current;
      if (tw) {
        const k = h.still ? 1 : Math.min(1, (t - tw.t0) / tw.dur);
        const e = ease(k);
        rot.current = [tw.from[0] + shortest(tw.from[0], tw.to[0]) * e, tw.from[1] + (tw.to[1] - tw.from[1]) * e, 0];
        dirty.current = true;
        if (k >= 1) tween.current = null;
      } else if (!h.still && h.visible && !h.pointer && !h.drag && !document.hidden) {
        if (geo.current && t > tour.current.next) {
          tour.current.next = t + TOUR;
          step.current();
        } else if (t > h.until) {
          rot.current = [rot.current[0] + SPEED * dt, rot.current[1], 0];
          dirty.current = true;
        }
      }
      if (dirty.current && h.visible) {
        dirty.current = false;
        draw();
      }
      frame = requestAnimationFrame(tick);
    };
    const seen = new IntersectionObserver(([e]) => {
      hold.current.visible = e.isIntersecting;
    });
    seen.observe(el);
    tour.current.next = performance.now() + 2500;
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
    };
  }, [draw]);

  const pick = useCallback((key: string | null, turn = false, auto = false) => {
    activeRef.current = key;
    setActive(key);
    setChosen(!auto);
    const i = abroad.findIndex((x) => x.key === key);
    if (i >= 0) tour.current.i = i;
    if (!auto) tour.current.next = performance.now() + TOUR_REST;
    hold.current.until = performance.now() + REST;
    dirty.current = true;
    const s = spots.find((x) => x.key === key);
    if (turn && s) {
      const to: [number, number] = [-s.lon, Math.max(-50, Math.min(50, -s.lat))];
      tween.current = { from: [rot.current[0], rot.current[1]], to, t0: performance.now(), dur: auto ? 1400 : 900 };
    }
  }, [spots, abroad]);

  // The tour goes round the places abroad in the order of the list, from wherever a reader last left it.
  step.current = () => {
    const i = (tour.current.i + 1) % abroad.length;
    pick(abroad[i].key, true, true);
  };

  // Dragging turns the globe under the pointer; a tap that does not move falls through to the place under it.
  const drag = useRef<{ x: number; y: number; moved: number } | null>(null);
  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    drag.current = { x: e.clientX, y: e.clientY, moved: 0 };
  };
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d || !svg.current) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    d.moved += Math.abs(dx) + Math.abs(dy);
    if (d.moved < 4) return;
    if (!hold.current.drag) {
      hold.current.drag = true;
      svg.current.setPointerCapture(e.pointerId);
      svg.current.classList.add("dragging");
    }
    const k = (180 / (Math.PI * R)) * (S / svg.current.clientWidth);
    tween.current = null;
    rot.current = [rot.current[0] + dx * k, Math.max(-70, Math.min(70, rot.current[1] - dy * k)), 0];
    d.x = e.clientX;
    d.y = e.clientY;
    dirty.current = true;
  };
  const onUp = () => {
    drag.current = null;
    if (hold.current.drag) {
      hold.current.drag = false;
      hold.current.until = performance.now() + REST;
      tour.current.next = performance.now() + TOUR_REST;
      svg.current?.classList.remove("dragging");
    }
  };

  const open = (s: GlobeSpotView, mouse: boolean) => {
    if (s.records.length === 1 && (mouse || activeRef.current === s.key)) router.push(s.records[0].href);
    else {
      pick(s.key);
      // On a phone the drawing is under the globe, so a tap brings it into view.
      if (!mouse && panel.current && panel.current.getBoundingClientRect().top > window.innerHeight * 0.6) panel.current.scrollIntoView({ block: "start", behavior: hold.current.still ? "auto" : "smooth" });
    }
  };

  const scene = GLOBE_SCENES[shown.key]?.();
  const lead = shown.records[0];
  const list = shown.key === "ghana" ? shown.records.slice(0, 8) : shown.records;

  return (
    <div className="globe" data-c="diaspora">
      {/* The panel sticks only within this grid, so a long list of records never slides over the place names below. */}
      <div className="globe-grid">
        <div className="globe-stage" onPointerEnter={() => (hold.current.pointer = true)} onPointerLeave={() => (hold.current.pointer = false)}>
          <svg
            ref={svg}
            viewBox={`0 0 ${S} ${S}`}
            role="img"
            aria-label={`A globe with a line from Accra to each of the ${abroad.length} places abroad in the diaspora collection`}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            <circle className="globe-sea" cx={S / 2} cy={S / 2} r={R} />
            <g className="globe-print">
              <path className="globe-tint" ref={(e) => void (layer.current.tint = e)} />
              <path className="globe-lit" ref={(e) => void (layer.current.lit = e)} />
              <path className="globe-on" ref={(e) => void (layer.current.on = e)} />
            </g>
            <path className="globe-grat" ref={(e) => void (layer.current.grat = e)} />
            <path className="globe-land" ref={(e) => void (layer.current.land = e)} />
            <path className="globe-borders" ref={(e) => void (layer.current.borders = e)} />
            {abroad.map((s) => (
              <path key={`${s.key}-${active === s.key}`} className={`globe-arc${active === s.key ? " on" : ""}`} pathLength={1} ref={(e) => void (arcs.current[s.key] = e)} />
            ))}
            {spots.map((s) => (
              <g
                key={s.key}
                className={`globe-dot${s.key === "ghana" ? " home" : ""}${active === s.key ? " on" : ""}`}
                ref={(e) => void (dots.current[s.key] = e)}
                onPointerEnter={(e) => e.pointerType === "mouse" && pick(s.key)}
                onClick={(e) => open(s, (e.nativeEvent as PointerEvent).pointerType === "mouse")}
              >
                <circle className="hit" r={16} />
                <circle className="ring" r={8} />
                <circle className="d" r={s.key === "ghana" ? 7 : Math.min(9, 3.6 + Math.sqrt(s.records.length) * 1.5)} />
              </g>
            ))}
            <text className="globe-label" ref={label}>
              {active ? shown.name : ""}
            </text>
            <circle className="globe-rim" cx={S / 2} cy={S / 2} r={R} />
          </svg>
        </div>

        <div className="globe-panel" aria-live={chosen ? "polite" : "off"} ref={panel}>
          {scene ? (
            <figure className="globe-art" data-c="diaspora">
              <PenScene key={shown.key} scene={scene} />
            </figure>
          ) : null}
          <h2 className="t-h2">{shown.name}</h2>
          <p className="t-small t-mute">
            {shown.key === "ghana"
              ? `${shown.records.length} records of people who came to Ghana and of what happened here.`
              : `${shown.country}, ${shown.records.length === 1 ? "one record" : `${shown.records.length} records`}.`}
          </p>
          {lead && shown.key !== "ghana" ? <p className="t-body">{lead.line}</p> : null}
          <ul className="globe-records">
            {list.map((r) => (
              <li key={r.id}>
                <Link className="link" href={r.href}>
                  {r.name}
                </Link>
                {r.era ? <span className="t-small t-mute"> {r.era.split(";")[0]}</span> : null}
              </li>
            ))}
          </ul>
          {shown.key === "ghana" ? <p className="t-small t-mute">The other {shown.records.length - list.length} are in the list below.</p> : null}
        </div>
      </div>

      <ul className="globe-index" aria-label="Places on the globe">
        {spots.map((s) => (
          <li key={s.key}>
            <button type="button" className="pick" aria-pressed={active === s.key} onPointerEnter={(e) => e.pointerType === "mouse" && pick(s.key, true)} onFocus={() => pick(s.key, true)} onClick={() => pick(s.key, true)}>
              {s.name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
