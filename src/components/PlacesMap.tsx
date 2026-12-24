"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import type { GeoJSONSource, Map as MlMap, Marker, StyleSpecification } from "maplibre-gl";
import { GEO } from "@/lib/geo";
import { srcSet, thumb } from "@/lib/photo";
import { onestGlyphs } from "@/lib/map-glyphs";
import { publicInfo, type PublicInfo } from "@/lib/public-info";
import {
  categoryWord,
  distanceWords,
  around,
  kindOf,
  LAYERS,
  layerOf,
  metres,
  placeById,
  searchPlaces,
  searchTowns,
  whereOf,
  type LayerKey,
  type PgLocality,
  type PgPlace,
} from "@/lib/placesgh";
import { GhanaMap, Picto, PLACE_KINDS, type MapRegion, type PlaceKind } from "./instruments";
import type { PlaceView } from "./explorers";

/* ------------------------------------------------------------------ types */

export interface MapPlace extends PlaceView {
  lat: number;
  lng: number;
  summary: string;
}

/** A town or city whose name Ghana Commons explains. */
export interface MapTown {
  id: string;
  name: string;
  also: string;
  kind: string;
  lat: number;
  lng: number;
  href: string;
}

/** Whatever the visitor chose: one of our places, a PlacesGH place, or a town. */
export type Found =
  | { type: "ours"; key: string; place: MapPlace; lat: number; lng: number }
  | { type: "pg"; key: string; place: PgPlace; lat: number; lng: number }
  | { type: "town"; key: string; name: string; line: string; href?: string; lat: number; lng: number };

interface Near {
  key: string;
  name: string;
  kind: PlaceKind;
  line: string;
  lat: number;
  lng: number;
  d: number;
  layer: LayerKey | "ours";
  ours?: MapPlace;
  pg?: PgPlace;
}

const nameOf = (f: Found) => (f.type === "town" ? f.name : f.place.name);
const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** The country as the drawn map frames it, west, south, east and north. */
const GHANA: [[number, number], [number, number]] = [
  [-3.26, 4.74],
  [1.2, 11.17],
];

/* ------------------------------------------------------------- geometry */

function unproject(x: number, y: number): [number, number] {
  const { lonMin, latMax, cosLat, scale } = GEO.projection;
  return [Math.round((x / (cosLat * scale) + lonMin) * 1e5) / 1e5, Math.round((latMax - y / scale) * 1e5) / 1e5];
}

/** The drawn region outlines turned back into longitude and latitude, so the street map carries the same drawing. */
function outlines(named: MapRegion[]) {
  const names = new Map(named.map((r) => [r.id, r.name.replace(/ Region$/, "")]));
  const rings = (d: string) =>
    d
      .split("Z")
      .map((part) => Array.from(part.matchAll(/[ML]\s*(-?[\d.]+)[ ,](-?[\d.]+)/g)).map((m) => unproject(Number(m[1]), Number(m[2]))))
      .filter((r) => r.length > 2)
      .map((r) => [...r, r[0]]);
  const shapes = Object.entries(GEO.regions).map(([id, r]) => {
    const parts = rings(r.d);
    const all = parts.flat();
    const xs = all.map((p) => p[0]);
    const ys = all.map((p) => p[1]);
    return {
      id,
      name: names.get(id) ?? id,
      parts,
      bounds: [
        [Math.min(...xs), Math.min(...ys)],
        [Math.max(...xs), Math.max(...ys)],
      ] as [[number, number], [number, number]],
      center: unproject(r.center[0], r.center[1]),
    };
  });
  return {
    shapes,
    regions: {
      type: "FeatureCollection" as const,
      features: shapes.map((s) => ({ type: "Feature" as const, properties: { id: s.id }, geometry: { type: "MultiPolygon" as const, coordinates: s.parts.map((r) => [r]) } })),
    },
    labels: {
      type: "FeatureCollection" as const,
      features: shapes.map((s) => ({ type: "Feature" as const, properties: { id: s.id, name: s.name }, geometry: { type: "Point" as const, coordinates: s.center } })),
    },
  };
}
type Outlines = ReturnType<typeof outlines>;

const STEPS = [100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000];
/** Three round distances that fit inside the view, such as 500 m, 1 km and 2 km. */
function ringsFor(reach: number): number[] {
  const i = STEPS.filter((s) => s <= reach * 0.96).length - 1;
  return STEPS.slice(Math.max(0, i - 2), i + 1);
}

/** Metres in one pixel, for MapLibre's 512-pixel tiles. */
const perPixel = (lat: number, zoom: number) => (78271.517 * Math.cos((lat * Math.PI) / 180)) / 2 ** zoom;

/** The zoom at which `reach` metres from the centre fill most of the shorter side of the map. */
function zoomFor(lat: number, reach: number, el: HTMLElement): number {
  const px = Math.min(el.clientWidth, el.clientHeight) * 0.44;
  return Math.max(10, Math.min(16.5, Math.log2((78271.517 * Math.cos((lat * Math.PI) / 180) * px) / reach)));
}

/* --------------------------------------------------------------- colour */

type Palette = Record<"bg" | "ink" | "mute" | "dim" | "faint" | "wash" | "accent", [number, number, number]>;

function readPalette(el: HTMLElement): Palette {
  const probe = document.createElement("span");
  el.appendChild(probe);
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  const get = (v: string): [number, number, number] => {
    probe.style.color = `var(${v})`;
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = getComputedStyle(probe).color;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    return [r, g, b];
  };
  const p: Palette = { bg: get("--bg"), ink: get("--ink"), mute: get("--mute"), dim: get("--dim"), faint: get("--faint"), wash: get("--wash"), accent: get("--accent") };
  probe.remove();
  return p;
}
const rgb = (c: [number, number, number]) => `rgb(${c.join(",")})`;
/** `t` of a over b. */
const mix = (a: [number, number, number], b: [number, number, number], t: number) => rgb(a.map((v, i) => Math.round(v * t + b[i] * (1 - t))) as [number, number, number]);

// The style is typed loosely where MapLibre's expression types cannot follow a nested expression.
const x = <T,>(e: unknown) => e as T;
const fadeIn = (from: number, to: number, top = 1) => x<number>(["interpolate", ["linear"], ["zoom"], from, 0, to, top]);
const hovered = ["boolean", ["feature-state", "hover"], false];

function styleFor(p: Palette, geo: Outlines, ours: GeoJSON.FeatureCollection, near: GeoJSON.FeatureCollection, chosen: GeoJSON.FeatureCollection): StyleSpecification {
  const road = (t: number) => mix(p.ink, p.bg, t);
  const name = x<string>(["coalesce", ["get", "name:latin"], ["get", "name"]]);
  return {
    version: 8,
    glyphs: "onest://{fontstack}/{range}.pbf",
    sources: {
      omt: { type: "vector", url: "https://tiles.openfreemap.org/planet" },
      regions: { type: "geojson", data: geo.regions, promoteId: "id" },
      labels: { type: "geojson", data: geo.labels, promoteId: "id" },
      ours: { type: "geojson", data: ours },
      near: { type: "geojson", data: near },
      chosen: { type: "geojson", data: chosen },
    },
    layers: [
      // Ghana is white on a pale ground at the scale of the country, so it stands out from its neighbours; closer in, the whole page turns to paper.
      { id: "paper", type: "background", paint: { "background-color": x<string>(["interpolate", ["linear"], ["zoom"], 7.5, rgb(p.wash), 9.5, rgb(p.bg)]) } },
      { id: "region-fill", type: "fill", source: "regions", maxzoom: 10, paint: { "fill-color": rgb(p.bg), "fill-opacity": x<number>(["interpolate", ["linear"], ["zoom"], 7.5, 1, 9.5, 0]) } },
      {
        id: "region-hover",
        type: "fill",
        source: "regions",
        maxzoom: 9.5,
        paint: { "fill-color": mix(p.accent, p.bg, 0.13), "fill-opacity": x<number>(["case", hovered, 1, 0]), "fill-opacity-transition": { duration: 180, delay: 0 } },
      },
      { id: "wood", type: "fill", source: "omt", "source-layer": "landcover", minzoom: 7.5, filter: ["in", ["get", "class"], ["literal", ["wood", "grass", "farmland"]]], paint: { "fill-color": rgb(p.wash), "fill-opacity": fadeIn(7.5, 10, 0.7) } },
      { id: "park", type: "fill", source: "omt", "source-layer": "park", minzoom: 7.5, paint: { "fill-color": rgb(p.wash), "fill-opacity": fadeIn(7.5, 10) } },
      { id: "water", type: "fill", source: "omt", "source-layer": "water", paint: { "fill-color": mix(p.faint, p.bg, 0.55) } },
      { id: "river", type: "line", source: "omt", "source-layer": "waterway", minzoom: 9, paint: { "line-color": mix(p.faint, p.bg, 0.8), "line-width": x<number>(["interpolate", ["linear"], ["zoom"], 9, 0.5, 15, 2]), "line-opacity": fadeIn(9, 10.5) } },
      { id: "building", type: "fill", source: "omt", "source-layer": "building", minzoom: 14, paint: { "fill-color": mix(p.ink, p.bg, 0.06), "fill-opacity": fadeIn(14, 15.5) } },
      { id: "rail", type: "line", source: "omt", "source-layer": "transportation", minzoom: 10, filter: ["==", ["get", "class"], "rail"], paint: { "line-color": road(0.3), "line-width": 0.8, "line-dasharray": [3, 3], "line-opacity": fadeIn(10, 11.5) } },
      {
        id: "street",
        type: "line",
        source: "omt",
        "source-layer": "transportation",
        minzoom: 11.5,
        filter: ["in", ["get", "class"], ["literal", ["minor", "service", "track"]]],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": road(0.13), "line-width": x<number>(["interpolate", ["exponential", 1.6], ["zoom"], 12, 0.4, 17, 5]), "line-opacity": fadeIn(11.5, 13) },
      },
      {
        id: "road",
        type: "line",
        source: "omt",
        "source-layer": "transportation",
        minzoom: 7.5,
        filter: ["in", ["get", "class"], ["literal", ["primary", "secondary", "tertiary"]]],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": road(0.24), "line-width": x<number>(["interpolate", ["exponential", 1.5], ["zoom"], 8, 0.4, 17, 7]), "line-opacity": fadeIn(7.5, 9.5) },
      },
      {
        id: "highway",
        type: "line",
        source: "omt",
        "source-layer": "transportation",
        minzoom: 7.5,
        filter: ["in", ["get", "class"], ["literal", ["motorway", "trunk"]]],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": road(0.36), "line-width": x<number>(["interpolate", ["exponential", 1.5], ["zoom"], 7.5, 0.6, 17, 9]), "line-opacity": fadeIn(7.5, 9) },
      },
      { id: "border", type: "line", source: "omt", "source-layer": "boundary", filter: ["==", ["get", "admin_level"], 2], paint: { "line-color": road(0.34), "line-width": 0.9, "line-dasharray": [3, 2.5] } },
      {
        id: "region",
        type: "line",
        source: "regions",
        maxzoom: 12,
        layout: { "line-join": "round" },
        paint: {
          "line-color": x<string>(["case", hovered, rgb(p.ink), road(0.3)]),
          "line-width": x<number>(["case", hovered, 1.4, 1]),
          "line-opacity": x<number>(["interpolate", ["linear"], ["zoom"], 8, 1, 11, 0]),
        },
      },
      {
        id: "road-name",
        type: "symbol",
        source: "omt",
        "source-layer": "transportation_name",
        minzoom: 14.5,
        layout: { "symbol-placement": "line", "text-field": name, "text-font": ["Onest Regular"], "text-size": 11.5 },
        paint: { "text-color": rgb(p.dim), "text-halo-color": rgb(p.bg), "text-halo-width": 1.6 },
      },
      {
        id: "country",
        type: "symbol",
        source: "omt",
        "source-layer": "place",
        maxzoom: 8.5,
        filter: ["all", ["==", ["get", "class"], "country"], ["!=", ["get", "iso_a2"], "GH"]],
        layout: { "text-field": x<string>(["coalesce", ["get", "name:en"], ["get", "name:latin"], ["get", "name"]]), "text-font": ["Onest Regular"], "text-size": 13, "text-letter-spacing": 0.02 },
        paint: { "text-color": rgb(p.dim), "text-halo-color": rgb(p.wash), "text-halo-width": 1.5 },
      },
      {
        id: "water-name",
        type: "symbol",
        source: "omt",
        "source-layer": "water_name",
        maxzoom: 11,
        layout: { "text-field": x<string>(["coalesce", ["get", "name:en"], ["get", "name:latin"], ["get", "name"]]), "text-font": ["Onest Regular"], "text-size": 12.5, "text-max-width": 7 },
        paint: { "text-color": rgb(p.dim), "text-halo-color": mix(p.faint, p.bg, 0.55), "text-halo-width": 1.2 },
      },
      {
        id: "region-name",
        type: "symbol",
        source: "labels",
        maxzoom: 9,
        layout: {
          "text-field": ["get", "name"],
          "text-font": ["Onest Regular"],
          "text-size": x<number>(["interpolate", ["linear"], ["zoom"], 5.5, 10.5, 8, 14]),
          "text-max-width": 6,
          "text-padding": 1,
        },
        paint: {
          "text-color": x<string>(["case", hovered, rgb(p.ink), rgb(p.dim)]),
          "text-halo-color": rgb(p.bg),
          "text-halo-width": 1.8,
          "text-opacity": x<number>(["interpolate", ["linear"], ["zoom"], 8, 1, 9, 0]),
        },
      },
      {
        id: "town",
        type: "symbol",
        source: "omt",
        "source-layer": "place",
        minzoom: 8,
        filter: ["in", ["get", "class"], ["literal", ["city", "town", "village", "suburb", "neighbourhood"]]],
        layout: {
          "text-field": name,
          "text-font": ["Onest Regular"],
          "text-size": x<number>(["interpolate", ["linear"], ["zoom"], 8, ["match", ["get", "class"], "city", 13, 12], 14, ["match", ["get", "class"], "city", 18, "town", 16, 12.5]]),
          "symbol-sort-key": x<number>(["match", ["get", "class"], "city", 0, "town", 1, "village", 2, 3]),
          "text-max-width": 8,
          "text-padding": 6,
        },
        paint: {
          "text-color": x<string>(["match", ["get", "class"], ["city", "town"], rgb(p.mute), rgb(p.dim)]),
          "text-halo-color": rgb(p.bg),
          "text-halo-width": 2,
          "text-opacity": x<number>(["step", ["zoom"], 0, 8, ["match", ["get", "class"], "city", 1, 0], 9.5, ["match", ["get", "class"], ["city", "town"], 1, 0], 12, ["match", ["get", "class"], ["neighbourhood"], 0, 1], 14, 1]),
        },
      },
      // The places PlacesGH lists around the one that was found. A mark that would cover another gives way, nearest first.
      {
        id: "near",
        type: "symbol",
        source: "near",
        minzoom: 9,
        layout: {
          "icon-image": x<string>(["concat", "m-", ["get", "kind"]]),
          "icon-anchor": "bottom",
          "icon-size": x<number>(["interpolate", ["linear"], ["zoom"], 10, 0.66, 15, 0.84]),
          "icon-padding": 3,
          "symbol-sort-key": x<number>(["get", "d"]),
          "text-field": x<string>(["step", ["zoom"], "", 15.5, ["get", "name"]]),
          "text-font": ["Onest Regular"],
          "text-size": 12,
          "text-anchor": "left",
          "text-offset": [0.9, -0.8],
          "text-optional": true,
          "text-max-width": 9,
        },
        paint: { "text-color": rgb(p.mute), "text-halo-color": rgb(p.bg), "text-halo-width": 2 },
      },
      {
        id: "ours",
        type: "symbol",
        source: "ours",
        layout: {
          "icon-image": x<string>(["concat", "k-", ["get", "kind"]]),
          "icon-anchor": "bottom",
          "icon-size": x<number>(["interpolate", ["linear"], ["zoom"], 6, 0.78, 9, 0.88, 14, 1]),
          "icon-padding": 1,
          "symbol-sort-key": x<number>(["get", "rank"]),
          "text-field": x<string>(["step", ["zoom"], "", 12.5, ["get", "name"]]),
          "text-font": ["Onest Medium"],
          "text-size": 13,
          "text-anchor": "left",
          "text-offset": [1.1, -0.9],
          "text-optional": true,
          "text-max-width": 10,
        },
        paint: { "text-color": rgb(p.ink), "text-halo-color": rgb(p.bg), "text-halo-width": 2, "icon-opacity": 0, "icon-opacity-transition": { duration: 900, delay: 150 } },
      },
      {
        id: "ours-on",
        type: "symbol",
        source: "ours",
        filter: ["==", ["get", "id"], ""],
        layout: {
          "icon-image": x<string>(["concat", "a-", ["get", "kind"]]),
          "icon-anchor": "bottom",
          "icon-size": x<number>(["interpolate", ["linear"], ["zoom"], 6, 1.15, 14, 1.4]),
          "icon-allow-overlap": true,
        },
      },
      {
        id: "near-on",
        type: "symbol",
        source: "near",
        filter: ["==", ["get", "key"], ""],
        layout: {
          "icon-image": x<string>(["concat", "a-", ["get", "kind"]]),
          "icon-anchor": "bottom",
          "icon-size": 1.15,
          "icon-allow-overlap": true,
          "text-allow-overlap": true,
          "text-field": ["get", "name"],
          "text-font": ["Onest Medium"],
          "text-size": 13.5,
          "text-anchor": "left",
          "text-offset": [1.25, -0.95],
          "text-max-width": 12,
        },
        paint: { "text-color": rgb(p.ink), "text-halo-color": rgb(p.bg), "text-halo-width": 2.4 },
      },
      // The name of the place that was found. Its drawing is an HTML mark that springs up; this layer holds its room so nothing else is set over it.
      {
        id: "chosen",
        type: "symbol",
        source: "chosen",
        layout: {
          "icon-image": x<string>(["concat", "a-", ["get", "kind"]]),
          "icon-anchor": "bottom",
          "icon-size": 1.55,
          "icon-allow-overlap": true,
          "text-allow-overlap": true,
          "text-field": ["get", "name"],
          "text-font": ["Onest Medium"],
          "text-size": 16,
          "text-anchor": "left",
          "text-offset": [1.45, -1.2],
          "text-max-width": 14,
        },
        paint: { "icon-opacity": 0, "text-color": rgb(p.ink), "text-halo-color": rgb(p.bg), "text-halo-width": 2.6 },
      },
    ],
  };
}

/** Draws every place mark in ink, in the accent, and in a quieter grey for the places around, as images the map can stamp. */
async function stamp(map: MlMap, p: Palette) {
  const kinds = Object.keys(PLACE_KINDS) as PlaceKind[];
  await Promise.all(
    kinds.flatMap((k) =>
      (["k", "a", "m"] as const).map(async (tone) => {
        const { d, hi } = PLACE_KINDS[k];
        const body = tone === "k" ? rgb(p.ink) : tone === "a" ? rgb(p.accent) : rgb(p.mute);
        const pick = tone === "k" ? rgb(p.accent) : tone === "a" ? rgb(p.ink) : rgb(p.mute);
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1.5 -1.5 27 24" width="54" height="48"><g stroke="${rgb(p.bg)}" stroke-width="1.7" stroke-linejoin="round" paint-order="stroke"><path d="${d}" fill="${body}" fill-rule="evenodd"/>${hi ? `<path d="${hi}" fill="${pick}"/>` : ""}</g></svg>`;
        const img = new Image(54, 48);
        img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
        await img.decode();
        const c = document.createElement("canvas");
        c.width = 54;
        c.height = 48;
        const ctx = c.getContext("2d")!;
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, 54, 48);
        const id = `${tone}-${k}`;
        if (map.hasImage(id)) map.updateImage(id, data);
        else map.addImage(id, data, { pixelRatio: 2 });
      }),
    ),
  );
}

const SWEEP_MS = 1400;
const SVG = "http://www.w3.org/2000/svg";
const calm = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** When the sweeping ring, easing out over SWEEP_MS, reaches `d` metres of `top`. */
const reachedAt = (d: number, top: number) => (d >= top ? SWEEP_MS : (1 - Math.cbrt(1 - d / top)) * SWEEP_MS);

/* ------------------------------------------------------------- the map */

export function PlacesMap({
  places,
  towns,
  regions,
  kind,
  hover,
  found,
  onFound,
  children,
}: {
  places: MapPlace[];
  towns: MapTown[];
  regions: MapRegion[];
  /** Show our places of one kind only. */
  kind: PlaceKind | null;
  /** The place a row in the list is pointing at. */
  hover: string | null;
  found: Found | null;
  onFound: (f: Found | null) => void;
  /** The list of every place, shown while nothing is chosen. */
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);
  const lib = useRef<typeof import("maplibre-gl") | null>(null);
  const chosen = useRef<Marker | null>(null);
  const rings = useRef<SVGSVGElement | null>(null);
  const ringAt = useRef<{ lat: number; lng: number } | null>(null);
  const peek = useRef<HTMLDivElement>(null);
  const peekAt = useRef<{ lat: number; lng: number } | null>(null);
  const pick = useRef(onFound);
  pick.current = onFound;
  const flight = useRef(0);
  /** The zoom the map landed at; well below it, the marks around the place would pile on top of it. */
  const landZoom = useRef<number | null>(null);
  const nearData = useRef<GeoJSON.FeatureCollection>({ type: "FeatureCollection", features: [] });
  const chosenData = useRef<GeoJSON.FeatureCollection>({ type: "FeatureCollection", features: [] });
  const nearBy = useRef(new Map<string, Near>());
  const setData = useCallback((id: "near" | "chosen", fc: GeoJSON.FeatureCollection) => {
    (id === "near" ? nearData : chosenData).current = fc;
    (map.current?.getSource(id) as GeoJSONSource | undefined)?.setData(fc);
  }, []);
  const geo = useMemo(() => outlines(regions), [regions]);
  const byId = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);
  const ours = useMemo<GeoJSON.FeatureCollection>(
    () => ({
      type: "FeatureCollection",
      features: places.map((p, i) => ({ type: "Feature", properties: { id: p.id, kind: p.kind, name: p.name, rank: p.photos.length ? i : 1000 + i }, geometry: { type: "Point", coordinates: [p.lng, p.lat] } })),
    }),
    [places],
  );
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState<LayerKey[]>(LAYERS.map((l) => l.key));
  const [near, setNear] = useState<Near[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [lit, setLit] = useState<string | null>(null);
  const [litNear, setLitNear] = useState<string | null>(null);
  const [reach, setReach] = useState(0);
  const [theme, setTheme] = useState(0);

  /** Keeps the rings centred on the place and sized to the map's zoom as it moves. */
  const drawRings = useCallback(() => {
    const svg = rings.current;
    const m = map.current;
    const at = ringAt.current;
    if (!svg || !m || !at) return;
    const c = m.project([at.lng, at.lat]);
    const mpp = perPixel(at.lat, m.getZoom());
    const g = svg.firstElementChild;
    if (!g) return;
    g.setAttribute("transform", `translate(${c.x.toFixed(1)} ${c.y.toFixed(1)})`);
    g.querySelectorAll<SVGCircleElement>("circle").forEach((el) => el.setAttribute("r", (Number(el.dataset.m) / mpp).toFixed(1)));
    g.querySelectorAll<SVGTextElement>("text").forEach((el) => el.setAttribute("y", (-Number(el.dataset.m) / mpp - 7).toFixed(1)));
  }, []);

  /** Places the small card with a photograph above the mark the pointer or a list row is on. */
  const placePeek = useCallback(() => {
    const el = peek.current;
    const m = map.current;
    const at = peekAt.current;
    if (!el || !m || !at) return;
    const c = m.project([at.lng, at.lat]);
    const w = m.getContainer().clientWidth;
    const below = c.y < 210;
    el.classList.toggle("below", below);
    el.style.transform = `translate(${Math.max(112, Math.min(w - 112, c.x)).toFixed(1)}px, ${c.y.toFixed(1)}px)`;
  }, []);

  /* Start the map once, and draw it again in the other palette when the theme changes. */
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let dead = false;
    let watch: MutationObserver | undefined;
    (async () => {
      const ml = await import("maplibre-gl");
      if (dead) return;
      lib.current = ml;
      try {
        ml.addProtocol("onest", async (params) => ({ data: await onestGlyphs(params.url) }));
      } catch {
        /* already added by an earlier map on this page */
      }
      const palette = readPalette(el);
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      const m = new ml.Map({
        container: el,
        style: styleFor(palette, geo, ours, nearData.current, chosenData.current),
        bounds: GHANA,
        fitBoundsOptions: { padding: 28 },
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        scrollZoom: false,
        cooperativeGestures: coarse,
        renderWorldCopies: false,
        maxBounds: [
          [-8, 1.5],
          [5.5, 14.5],
        ],
        minZoom: 5.2,
        maxZoom: 17.5,
        fadeDuration: 160,
        locale: { "CooperativeGesturesHandler.MobileHelpText": "Use two fingers to move the map", "CooperativeGesturesHandler.WindowsHelpText": "Hold Ctrl and scroll to zoom the map", "CooperativeGesturesHandler.MacHelpText": "Hold ⌘ and scroll to zoom the map" },
      });
      m.touchZoomRotate.disableRotation();
      map.current = m;
      // The rings live in the map's own layer of HTML, under the marks, and are moved with the map rather than redrawn as data.
      const svg = document.createElementNS(SVG, "svg");
      svg.classList.add("atlas-rings");
      svg.setAttribute("aria-hidden", "true");
      m.getCanvasContainer().appendChild(svg);
      rings.current = svg;
      await stamp(m, palette);
      m.on("load", () => {
        if (dead) return;
        setReady(true);
        m.setPaintProperty("ours", "icon-opacity", 1);
        // Make the label sheets while the map is idle, so none has to be made in the middle of a flight.
        const warm = () => ["Onest Regular/0-255", "Onest Medium/0-255", "Onest Regular/256-511", "Onest Regular/512-767", "Onest Medium/256-511"].forEach((r) => onestGlyphs(`onest://${r}.pbf`));
        if ("requestIdleCallback" in window) window.requestIdleCallback(warm);
        else setTimeout(warm, 600);
      });
      m.on("move", () => {
        drawRings();
        placePeek();
      });
      const far = () => el.parentElement?.classList.toggle("far", landZoom.current !== null && m.getZoom() < landZoom.current - 1.6);
      m.on("zoom", far);
      let region: string | null = null;
      const lightRegion = (id: string | null) => {
        if (region === id) return;
        for (const source of ["regions", "labels"]) {
          if (region) m.setFeatureState({ source, id: region }, { hover: false });
          if (id) m.setFeatureState({ source, id }, { hover: true });
        }
        region = id;
      };
      /** Our place under the pointer, or else a PlacesGH place. */
      const hitAt = (pt: { x: number; y: number }) => {
        const f = m.queryRenderedFeatures(
          [
            [pt.x - 7, pt.y - 7],
            [pt.x + 7, pt.y + 7],
          ],
          { layers: ["ours", "near"].filter((l) => m.getLayer(l)) },
        );
        const o = f.find((x) => x.layer.id === "ours");
        if (o) return { ours: o.properties?.id as string };
        const n = f.find((x) => x.layer.id === "near");
        return n ? { near: n.properties?.key as string } : {};
      };
      const regionAt = (pt: { x: number; y: number }) => (m.getZoom() < 9 ? (m.queryRenderedFeatures([pt.x, pt.y], { layers: ["region-fill"] })[0]?.properties?.id as string | undefined) : undefined);
      m.on("mousemove", (e) => {
        const hit = hitAt(e.point);
        const r = hit.ours || hit.near ? undefined : regionAt(e.point);
        setLit(hit.ours ?? null);
        setLitNear(hit.near ?? null);
        lightRegion(r ?? null);
        m.getCanvas().style.cursor = hit.ours || hit.near || r ? "pointer" : "";
      });
      m.on("mouseout", () => {
        setLit(null);
        setLitNear(null);
        lightRegion(null);
      });
      m.on("click", (e) => {
        const hit = hitAt(e.point);
        const p = hit.ours ? byId.get(hit.ours) : undefined;
        if (p) return pick.current({ type: "ours", key: p.id, place: p, lat: p.lat, lng: p.lng });
        const n = hit.near ? nearBy.current.get(hit.near) : undefined;
        if (n?.pg) return pick.current({ type: "pg", key: n.key, place: n.pg, lat: n.lat, lng: n.lng });
        const shape = geo.shapes.find((s) => s.id === regionAt(e.point));
        if (shape) m.fitBounds(shape.bounds, { padding: 44, duration: calm() ? 0 : 1300, essential: true });
      });
      // The wheel zooms only once the visitor has chosen the map, so scrolling the page never gets caught in it.
      if (!coarse) {
        el.addEventListener("pointerdown", () => m.scrollZoom.enable());
        el.addEventListener("pointerleave", () => m.scrollZoom.disable());
      }
      // Only the theme toggle matters here; the smooth-scrolling script also changes classes on the root element as the page moves.
      let dark = document.documentElement.classList.contains("dark");
      watch = new MutationObserver(async () => {
        const now = document.documentElement.classList.contains("dark");
        if (now === dark) return;
        dark = now;
        const next = readPalette(el);
        m.setStyle(styleFor(next, geo, ours, nearData.current, chosenData.current), { diff: true });
        await stamp(m, next);
        m.setPaintProperty("ours", "icon-opacity", 1);
        setTheme((t) => t + 1);
      });
      watch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    })();
    return () => {
      dead = true;
      watch?.disconnect();
      map.current?.remove();
      map.current = null;
    };
    // The map is made once; its handlers read the latest values through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* The kind filter in the key, and the place a list row or the pointer is on. */
  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    const hide = found?.type === "ours" ? found.key : "";
    m.setFilter("ours", ["all", kind ? ["==", ["get", "kind"], kind] : true, ["!=", ["get", "id"], hide]]);
    const on = hover ?? (litNear && byId.has(litNear) ? litNear : lit);
    m.setFilter("ours-on", ["==", ["get", "id"], on && on !== hide ? on : ""]);
    m.setFilter("near", ["in", ["get", "layer"], ["literal", shown]]);
    m.setFilter("near-on", ["==", ["get", "key"], litNear && !byId.has(litNear) ? litNear : ""]);
    // The street map's own label for a town would sit on top of the name of the town that was found.
    m.setFilter("town", ["all", ["in", ["get", "class"], ["literal", ["city", "town", "village", "suburb", "neighbourhood"]]], ["!=", ["coalesce", ["get", "name:latin"], ["get", "name"]], found?.type === "town" ? found.name : ""]]);
  }, [ready, kind, hover, lit, litNear, found, theme, byId, shown]);

  /* The card over the mark that is pointed at, whether on the map or in the list. */
  const peekId = hover ?? lit ?? (litNear && byId.has(litNear) ? litNear : null);
  const peeked = peekId && !(found?.type === "ours" && found.key === peekId) ? byId.get(peekId) : undefined;
  useEffect(() => {
    peekAt.current = peeked ? { lat: peeked.lat, lng: peeked.lng } : null;
    placePeek();
  }, [peeked, placePeek]);

  /* On a phone the map sits above the list, so bring it into view when something is chosen. */
  useEffect(() => {
    const el = box.current?.parentElement;
    if (!found || !el) return;
    const r = el.getBoundingClientRect();
    if (r.top < -r.height * 0.4 || r.top > window.innerHeight * 0.6) el.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" });
  }, [found]);

  /** Puts the places around on the map in bands, each as the sweeping ring passes it, so they rise from the centre outwards. */
  const place = useCallback(
    (list: Near[], top: number, since: number, id: number) => {
      const theirs = list.filter((n) => n.layer !== "ours");
      nearBy.current = new Map(theirs.map((n) => [n.key, n]));
      const fc = (upTo: number): GeoJSON.FeatureCollection => ({
        type: "FeatureCollection",
        features: theirs
          .filter((n) => reachedAt(n.d, top) <= upTo)
          .map((n) => ({ type: "Feature", properties: { key: n.key, kind: n.kind, name: n.name, layer: n.layer, d: Math.round(n.d) }, geometry: { type: "Point", coordinates: [n.lng, n.lat] } })),
      });
      if (!top) return setData("near", fc(Infinity));
      const step = () => {
        if (id !== flight.current) return;
        const t = performance.now() - since;
        setData("near", fc(t >= SWEEP_MS ? Infinity : t));
        if (t < SWEEP_MS) setTimeout(step, 110);
      };
      step();
    },
    [setData],
  );

  /** Three rings at round distances, and one more that sweeps out past them once. */
  const ring = useCallback(
    (to: { lat: number; lng: number }, radii: number[], still: boolean) => {
      const svg = rings.current;
      if (!svg) return;
      const top = radii[radii.length - 1] * 1.06;
      const g = document.createElementNS(SVG, "g");
      for (const r of radii) {
        const delay = still ? 0 : Math.round(reachedAt(r, top));
        const c = document.createElementNS(SVG, "circle");
        c.dataset.m = String(r);
        c.setAttribute("class", "ring");
        c.style.animationDelay = `${delay}ms`;
        const t = document.createElementNS(SVG, "text");
        t.dataset.m = String(r);
        t.setAttribute("class", "ring-label");
        t.setAttribute("text-anchor", "middle");
        t.style.animationDelay = `${delay}ms`;
        t.textContent = distanceWords(r);
        g.append(c, t);
      }
      if (!still) {
        const s = document.createElementNS(SVG, "circle");
        s.dataset.m = String(top);
        s.setAttribute("class", "sweep");
        g.append(s);
      }
      svg.replaceChildren(g);
      ringAt.current = to;
      drawRings();
    },
    [drawRings],
  );

  /* Flying to whatever was found, then the rings and the places around it. */
  useEffect(() => {
    const m = map.current;
    const el = box.current;
    if (!m || !el || !ready) return;
    const id = ++flight.current;
    const ctrl = new AbortController();
    chosen.current?.remove();
    chosen.current = null;
    rings.current?.replaceChildren();
    ringAt.current = null;
    landZoom.current = null;
    setData("near", { type: "FeatureCollection", features: [] });
    setData("chosen", { type: "FeatureCollection", features: [] });
    nearBy.current = new Map();
    box.current?.parentElement?.classList.remove("far");
    setNear([]);
    setFailed(false);
    const still = calm();
    if (!found) {
      setLoading(false);
      m.fitBounds(GHANA, { padding: 28, duration: still ? 0 : 1600, essential: true });
      return () => ctrl.abort();
    }
    const to = { lat: found.lat, lng: found.lng };
    const wide = found.type === "town";
    // A town is seen with its streets around it; a single building closer in.
    const far = wide ? 3200 : 1100;
    setReach(far);
    setLoading(true);
    // Ask PlacesGH straight away, so its answer is usually back before the map lands.
    const theirs = around(to.lat, to.lng, wide, ctrl.signal).catch((e) => {
      if (!ctrl.signal.aborted) {
        setFailed(true);
        console.warn(e);
      }
      return [] as PgPlace[];
    });
    const zoom = zoomFor(to.lat, far, el);
    landZoom.current = zoom;
    // Listen before moving: a jump ends at once, and its end would otherwise be missed.
    const landed = new Promise<void>((r) => m.once("moveend", () => r()));
    if (still) m.jumpTo({ center: [to.lng, to.lat], zoom });
    else {
      // A set length, longer for a longer way, since MapLibre's own reckoning runs to five seconds from the whole country to one street.
      const from = m.getCenter();
      const span = Math.abs(zoom - m.getZoom()) + Math.log2(1 + metres({ lat: from.lat, lng: from.lng }, to) / 2000);
      m.flyTo({ center: [to.lng, to.lat], zoom, curve: 1.42, duration: Math.round(Math.max(1100, Math.min(2400, 700 + span * 150))), essential: true });
    }
    const ours: Near[] = places
      .filter((p) => !(found.type === "ours" && p.id === found.key))
      .map((p) => ({ key: p.id, name: p.name, kind: p.kind, line: `${PLACE_KINDS[p.kind].one}, ${p.town}`, lat: p.lat, lng: p.lng, d: metres(to, p), layer: "ours" as const, ours: p }))
      .filter((n) => n.d < 30000);
    const merge = (got: PgPlace[]): Near[] => {
      const seen: Array<{ lat: number; lng: number; name: string }> = [...ours, ...(found.type === "town" ? [] : [{ ...to, name: nameOf(found) }])];
      const out: Near[] = [];
      for (const p of got) {
        if (found.type === "pg" && p.id === found.key) continue;
        const at = { lat: p.location.lat, lng: p.location.lng };
        const words = fold(p.name).split(/\W+/).filter((w) => w.length > 3);
        // The same building listed twice, once by us and once by PlacesGH, or twice by PlacesGH.
        const twin = (n: { lat: number; lng: number; name: string }) => metres(n, at) < 250 && (fold(n.name) === fold(p.name) || words.some((w) => fold(n.name).includes(w)));
        if (seen.some(twin)) continue;
        const n: Near = { key: p.id, name: p.name, kind: kindOf(p), line: categoryWord(p.category), lat: at.lat, lng: at.lng, d: p.distance_m ?? metres(to, at), layer: layerOf(p.category), pg: p };
        seen.push(n);
        out.push(n);
      }
      return [...ours, ...out].sort((a, b) => a.d - b.d);
    };
    (async () => {
      await landed;
      if (id !== flight.current) return;
      const ml = lib.current;
      if (ml) {
        const k = PLACE_KINDS[found.type === "ours" ? found.place.kind : found.type === "pg" ? kindOf(found.place) : "village"];
        const pin = document.createElement("div");
        pin.className = "chosen-mark";
        pin.innerHTML = `<svg viewBox="0 -0.5 24 22.5" aria-hidden="true"><path d="${k.d}" fill-rule="evenodd"/>${k.hi ? `<path class="hi" d="${k.hi}"/>` : ""}</svg>`;
        chosen.current = new ml.Marker({ element: pin, anchor: "bottom" }).setLngLat([to.lng, to.lat]).addTo(m);
      }
      const kind = found.type === "ours" ? found.place.kind : found.type === "pg" ? kindOf(found.place) : "village";
      setData("chosen", { type: "FeatureCollection", features: [{ type: "Feature", properties: { kind, name: nameOf(found) }, geometry: { type: "Point", coordinates: [to.lng, to.lat] } }] });
      const radii = ringsFor(far);
      const since = performance.now();
      ring(to, radii, still);
      const all = merge(await theirs);
      if (id !== flight.current) return;
      setNear(all);
      setLoading(false);
      place(all, still ? 0 : radii[radii.length - 1] * 1.06, since, id);
    })();
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [found, ready]);

  const zoom = (by: number) => map.current?.easeTo({ zoom: (map.current?.getZoom() ?? 7) + by, duration: calm() ? 0 : 300 });

  return (
    <div className="split atlas">
      <div className="a7 sticky atlas-side">
        <div className={`atlas-map${ready ? " ready" : ""}`} data-lenis-prevent>
          <div ref={box} className="atlas-canvas" aria-label={found ? `Map around ${nameOf(found)}` : "Map of Ghana with the places in this collection"} />
          {/* The drawn map stands in until the street map has loaded, framed the same way, so the change is seamless. */}
          <div className="atlas-drawn" aria-hidden="true">
            <GhanaMap regions={regions} linked={false} className="quiet" style={{ height: "100%", width: "auto", maxWidth: "100%" }} />
          </div>
          <div ref={peek} className={`atlas-peek${peeked ? " on" : ""}`} aria-hidden="true">
            {peeked ? (
              <div className="atlas-peek-in" key={peeked.id}>
                {peeked.photos[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={thumb(peeked.photos[0].src)} width={peeked.photos[0].width} height={peeked.photos[0].height} alt="" decoding="async" />
                ) : null}
                <b>{peeked.name}</b>
                <small>
                  {PLACE_KINDS[peeked.kind].one} at {peeked.town}
                </small>
              </div>
            ) : null}
          </div>
          <div className="atlas-zoom">
            <button type="button" className="round" onClick={() => zoom(1)} aria-label="Zoom in">
              <svg viewBox="0 0 12 12" aria-hidden="true">
                <path d="M6 2v8M2 6h8" />
              </svg>
            </button>
            <button type="button" className="round" onClick={() => zoom(-1)} aria-label="Zoom out">
              <svg viewBox="0 0 12 12" aria-hidden="true">
                <path d="M2 6h8" />
              </svg>
            </button>
          </div>
        </div>
        <p className="t-small t-mute atlas-credit">
          {found ? null : <span className="atlas-hint">Choose a drawing to go to that place, or a region to go closer. </span>}
          Streets from{" "}
          <a className="link" href="https://www.openstreetmap.org/copyright" rel="noreferrer">
            OpenStreetMap contributors
          </a>{" "}
          by way of{" "}
          <a className="link" href="https://openfreemap.org" rel="noreferrer">
            OpenFreeMap
          </a>
          . Places nearby from{" "}
          <a className="link" href="https://placesgh.dev" rel="noreferrer">
            PlacesGH
          </a>
          , ODbL. Region borders from geoBoundaries.
        </p>
      </div>
      <div className="a5">
        {found ? (
          <FoundPanel key={found.key} found={found} near={near} reach={reach} loading={loading} failed={failed} shown={shown} setShown={setShown} lit={litNear} setLit={setLitNear} onFound={onFound} />
        ) : (
          children
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ the panel */

const known = new Map<string, PublicInfo>();

/** What Wikipedia, Wikidata and Commons have on a PlacesGH place, kept for the visit so going back to it costs nothing. */
function usePublic(p: PgPlace | null): { info: PublicInfo | null; waiting: boolean } {
  const [info, setInfo] = useState<PublicInfo | null>(p ? (known.get(p.id) ?? null) : null);
  const [waiting, setWaiting] = useState(!!p && !known.has(p.id));
  useEffect(() => {
    if (!p) return;
    if (known.has(p.id)) {
      setInfo(known.get(p.id)!);
      setWaiting(false);
      return;
    }
    const ctrl = new AbortController();
    setWaiting(true);
    publicInfo(p, ctrl.signal)
      .then((i) => {
        known.set(p.id, i);
        setInfo(i);
      })
      .catch(() => !ctrl.signal.aborted && setInfo({ photos: [], facts: [] }))
      .finally(() => !ctrl.signal.aborted && setWaiting(false));
    return () => ctrl.abort();
  }, [p]);
  return { info, waiting };
}

function FoundPanel({
  found,
  near,
  reach,
  loading,
  failed,
  shown,
  setShown,
  lit,
  setLit,
  onFound,
}: {
  found: Found;
  near: Near[];
  reach: number;
  loading: boolean;
  failed: boolean;
  shown: LayerKey[];
  setShown: (l: LayerKey[]) => void;
  lit: string | null;
  setLit: (k: string | null) => void;
  onFound: (f: Found | null) => void;
}) {
  const [all, setAll] = useState(false);
  const ours = near.filter((n) => n.layer === "ours" && n.d <= Math.max(reach * 2, 4000));
  const theirs = near.filter((n) => n.layer !== "ours");
  const present = LAYERS.filter((l) => theirs.some((n) => n.layer === l.key));
  const listed = theirs.filter((n) => shown.includes(n.layer as LayerKey));
  const visible = all ? listed : listed.slice(0, 16);
  const photo = found.type === "ours" ? found.place.photos[0] : undefined;
  const name = nameOf(found);
  const { info, waiting } = usePublic(found.type === "pg" ? found.place : null);
  const [shot, setShot] = useState(0);
  const pic = info?.photos[shot];
  return (
    <div className="found">
      <button type="button" className="found-back" onClick={() => onFound(null)}>
        <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
          <path d="M7.5 2.5 4 6l3.5 3.5" />
        </svg>
        All of Ghana
      </button>
      {photo ? (
        <figure className="print">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.src} srcSet={srcSet(photo.src, photo.width)} sizes="(max-width: 860px) 100vw, 38vw" width={photo.width} height={photo.height} alt={photo.alt} decoding="async" />
          <figcaption className="t-small t-mute">
            {photo.title ? `${photo.title.replace(/\.$/, "")}. ` : ""}
            {photo.credit}, {photo.license}.
          </figcaption>
        </figure>
      ) : pic ? (
        <figure className="print" key={pic.src}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={pic.src} width={pic.width} height={pic.height} alt={pic.title} decoding="async" />
          <figcaption className="t-small t-mute">
            {pic.title.replace(/\.$/, "")}. {pic.credit}, {pic.license}, from{" "}
            <a className="link" href={pic.page} rel="noreferrer">
              Wikimedia Commons
            </a>
            .
          </figcaption>
        </figure>
      ) : null}
      {info && info.photos.length > 1 ? (
        <div className="found-shots" role="group" aria-label={`Photographs of ${name}`}>
          {info.photos.slice(0, 8).map((p, i) => (
            <button key={p.src} type="button" aria-pressed={i === shot} aria-label={p.title} onClick={() => setShot(i)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.src} width={p.width} height={p.height} alt="" loading="lazy" decoding="async" />
            </button>
          ))}
        </div>
      ) : null}
      <h2 className="t-title found-name">{name}</h2>
      {found.type === "ours" ? (
        <>
          <p className="t-mute found-line">
            {PLACE_KINDS[found.place.kind].one} at {found.place.town}, {lower(found.place.era)}.
          </p>
          <p className="found-says">{found.place.summary}</p>
          <p>
            <Link href={found.place.href} className="link">
              Read about {name}
            </Link>
          </p>
        </>
      ) : found.type === "pg" ? (
        <>
          <p className="t-mute found-line">
            {categoryWord(found.place.category)}
            {whereOf(found.place) ? ` in ${whereOf(found.place)}` : ""}.
          </p>
          {waiting ? (
            <div className="found-wait" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
          ) : info?.summary ? (
            <>
              <p className="found-says">{info.summary.text}</p>
              <p className="t-small t-mute">
                From{" "}
                <a className="link" href={info.summary.url} rel="noreferrer">
                  Wikipedia
                </a>
                , CC BY-SA 4.0.
              </p>
            </>
          ) : null}
          {info?.facts.length ? (
            <dl className="found-facts">
              {info.facts.map((f) => (
                <div key={f.label}>
                  <dt>{f.label}</dt>
                  <dd>
                    {f.href ? (
                      <a className="link" href={f.href} rel="noreferrer">
                        {f.value}
                      </a>
                    ) : (
                      f.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
          <p className="t-small t-mute found-from">Listed by PlacesGH from OpenStreetMap and other open sources.</p>
        </>
      ) : (
        <>
          <p className="t-mute found-line">{found.line}.</p>
          {found.href ? (
            <p className="found-says">
              <Link href={found.href} className="link">
                How {name} got its name
              </Link>
            </p>
          ) : null}
        </>
      )}

      {ours.length ? (
        <section className="found-ours" aria-label={`Places from Ghana Commons near ${name}`}>
          <h3 className="t-title">Nearby in the collection</h3>
          <div className="found-prints">
            {ours.slice(0, 6).map((n) => (
              <button
                key={n.key}
                type="button"
                className={`found-print${lit === n.key ? " on" : ""}`}
                onClick={() => n.ours && onFound({ type: "ours", key: n.key, place: n.ours, lat: n.lat, lng: n.lng })}
                onPointerEnter={() => setLit(n.key)}
                onPointerLeave={() => setLit(null)}
                onFocus={() => setLit(n.key)}
                onBlur={() => setLit(null)}
              >
                {n.ours?.photos[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={thumb(n.ours.photos[0].src)} width={n.ours.photos[0].width} height={n.ours.photos[0].height} alt="" loading="lazy" decoding="async" />
                ) : (
                  <span className="found-print-mark">
                    <Picto kind={n.kind} size={40} />
                  </span>
                )}
                <span className="found-print-name">{n.name}</span>
                <small>{distanceWords(n.d)} away</small>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      <section className="found-near" aria-label={`Other places near ${name}`}>
        <h3 className="t-title">Around {found.type === "town" ? name : "it"}</h3>
        {present.length > 1 ? (
          <div className="legend" role="group" aria-label="What to show around it">
            {present.map((l) => (
              <button key={l.key} type="button" aria-pressed={shown.includes(l.key)} onClick={() => setShown(shown.includes(l.key) ? shown.filter((k) => k !== l.key) : [...shown, l.key])}>
                <Picto kind={l.kind} size={20} />
                {l.label}
              </button>
            ))}
          </div>
        ) : null}
        {loading ? (
          <div className="rows" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="row near-row skeleton" />
            ))}
          </div>
        ) : (
          <div className="rows" aria-live="polite">
            {visible.map((n) => (
              <button
                key={n.key}
                type="button"
                className={`row near-row${lit === n.key ? " on" : ""}`}
                onClick={() => n.pg && onFound({ type: "pg", key: n.key, place: n.pg, lat: n.lat, lng: n.lng })}
                onPointerEnter={() => setLit(n.key)}
                onPointerLeave={() => setLit(null)}
                onFocus={() => setLit(n.key)}
                onBlur={() => setLit(null)}
              >
                <span className="row-title with-picto">
                  <Picto kind={n.kind} size={22} />
                  <span>
                    {n.name}
                    <small>{n.line}</small>
                  </span>
                </span>
                <span className="near-d">{distanceWords(n.d)}</span>
              </button>
            ))}
            {failed ? (
              <p className="t-small t-mute" style={{ paddingBlock: 20 }}>
                PlacesGH did not answer, so only places from Ghana Commons are shown. Try again in a minute.
              </p>
            ) : !listed.length ? (
              <p className="t-small t-mute" style={{ paddingBlock: 20 }}>
                {theirs.length ? "Switch on a kind of place above to list it here." : `Nothing else is listed within ${found.type === "town" ? "8" : "5"} km.`}
              </p>
            ) : null}
          </div>
        )}
        {visible.length < listed.length ? (
          <button type="button" className="btn ghost" style={{ marginTop: 24 }} onClick={() => setAll(true)}>
            Show all {listed.length}
          </button>
        ) : null}
      </section>
    </div>
  );
}

/* ----------------------------------------------------------- the search */

type Option =
  | { group: "ours"; id: string; label: string; line: string; kind: PlaceKind; found: Found }
  | { group: "towns"; id: string; label: string; line: string; kind: PlaceKind; found: Found }
  | { group: "more"; id: string; label: string; line: string; kind: PlaceKind; found: Found };

const GROUPS: Record<Option["group"], string> = { ours: "In Ghana Commons", towns: "Towns, cities and neighbourhoods", more: "Other places, from PlacesGH" };

function score(hay: string, q: string): number {
  const h = fold(hay);
  if (h.startsWith(q)) return 3;
  if (h.split(/[\s,()'-]+/).some((w) => w.startsWith(q))) return 2;
  return h.includes(q) ? 1 : 0;
}

const townWord = (t: string) => (t === "city" ? "City" : t === "town" ? "Town" : t === "suburb" ? "Neighbourhood" : "Village");

export function PlacesSearch({ places, towns, onFound, busy }: { places: MapPlace[]; towns: MapTown[]; onFound: (f: Found) => void; busy?: boolean }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [remote, setRemote] = useState<{ q: string; towns: PgLocality[]; places: PgPlace[]; failed?: boolean } | null>(null);
  const [waiting, setWaiting] = useState(false);
  const list = useId();
  const input = useRef<HTMLInputElement>(null);
  const k = fold(q.trim());

  useEffect(() => {
    if (k.length < 2) {
      setRemote(null);
      setWaiting(false);
      return;
    }
    const ctrl = new AbortController();
    setWaiting(true);
    const t = setTimeout(() => {
      Promise.all([searchTowns(k, ctrl.signal), searchPlaces(k, ctrl.signal)])
        .then(([tw, pl]) => setRemote({ q: k, towns: tw, places: pl }))
        .catch(() => !ctrl.signal.aborted && setRemote({ q: k, towns: [], places: [], failed: true }))
        .finally(() => !ctrl.signal.aborted && setWaiting(false));
    }, 220);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [k]);

  const options = useMemo<Option[]>(() => {
    if (!k) return [];
    const ours = places
      .map((p) => ({ p, s: Math.max(score(p.name, k) * 2, score(p.town, k)) }))
      .filter((x) => x.s)
      .sort((a, b) => b.s - a.s || Number(!a.p.photos.length) - Number(!b.p.photos.length))
      .slice(0, 5)
      .map(({ p }): Option => ({ group: "ours", id: p.id, label: p.name, line: `${PLACE_KINDS[p.kind].one}, ${p.town}`, kind: p.kind, found: { type: "ours", key: p.id, place: p, lat: p.lat, lng: p.lng } }));
    const ourTowns = towns
      .map((t) => ({ t, s: Math.max(score(t.name, k) * 2, score(t.also, k)) }))
      .filter((x) => x.s)
      .sort((a, b) => b.s - a.s)
      .slice(0, 3)
      .map(({ t }): Option => ({ group: "towns", id: t.id, label: t.name, line: t.kind, kind: "village", found: { type: "town", key: `${t.lat.toFixed(4)},${t.lng.toFixed(4)}`, name: t.name, line: t.kind, href: t.href, lat: t.lat, lng: t.lng } }));
    const r = remote && remote.q === k ? remote : null;
    const theirTowns = (r?.towns ?? [])
      .filter((t) => !ourTowns.some((o) => fold(o.label) === fold(t.name) && metres(o.found, { lat: t.location.lat, lng: t.location.lng }) < 8000))
      .slice(0, Math.max(0, 4 - ourTowns.length))
      .map((t): Option => {
        const line = `${townWord(t.type)}${t.region?.name ? ` in ${t.region.name} Region` : ""}`;
        return { group: "towns", id: t.id, label: t.name, line, kind: "village", found: { type: "town", key: `${t.location.lat.toFixed(4)},${t.location.lng.toFixed(4)}`, name: t.name, line, lat: t.location.lat, lng: t.location.lng } };
      });
    const more = (r?.places ?? [])
      .filter((p) => !ours.some((o) => o.found.type === "ours" && metres(o.found, { lat: p.location.lat, lng: p.location.lng }) < 400))
      .slice(0, 4)
      .map((p): Option => ({ group: "more", id: p.id, label: p.name, line: [categoryWord(p.category), whereOf(p).split(",")[0]].filter(Boolean).join(", "), kind: kindOf(p), found: { type: "pg", key: p.id, place: p, lat: p.location.lat, lng: p.location.lng } }));
    return [...ours, ...ourTowns, ...theirTowns, ...more];
  }, [k, places, towns, remote]);

  useEffect(() => setActive(0), [k]);

  const choose = (o: Option | undefined) => {
    if (!o) return;
    onFound(o.found);
    setQ(o.label);
    setOpen(false);
    input.current?.blur();
  };
  const show = open && k.length > 0;
  const failed = remote?.q === k && remote.failed;

  return (
    <div className={`seek-wrap${busy || waiting ? " busy" : ""}`}>
      <label className="seek">
        <span className="sr-only">Find a place, town or city in Ghana</span>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="m10.6 10.6 3.4 3.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
        <input
          ref={input}
          type="search"
          role="combobox"
          aria-expanded={show}
          aria-controls={list}
          aria-autocomplete="list"
          aria-activedescendant={show && options[active] ? `${list}-${active}` : undefined}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              setActive((a) => Math.min(options.length - 1, a + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(0, a - 1));
            } else if (e.key === "Enter") {
              e.preventDefault();
              choose(options[active]);
            } else if (e.key === "Escape") setOpen(false);
          }}
          placeholder="Find a place, town or city"
          autoComplete="off"
          spellCheck={false}
        />
      </label>
      {show ? (
        <div className="seek-list" id={list} role="listbox" aria-label="Places that match">
          {options.map((o, i) => (
            <div key={`${o.group}-${o.id}`} role="presentation">
              {i === 0 || options[i - 1].group !== o.group ? (
                <p className="seek-group" role="presentation">
                  {GROUPS[o.group]}
                </p>
              ) : null}
              <div
                id={`${list}-${i}`}
                role="option"
                aria-selected={i === active}
                className="seek-option"
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => choose(o)}
                onPointerEnter={() => setActive(i)}
              >
                <Picto kind={o.kind} size={22} />
                <span>
                  <b className="seek-name">{o.label}</b>
                  <small>{o.line}</small>
                </span>
              </div>
            </div>
          ))}
          {!options.length && !waiting ? <p className="seek-none">Nothing by that name yet. Try a town, such as Tamale or Ho.</p> : null}
          {failed ? <p className="seek-none">PlacesGH is not answering, so only places from Ghana Commons are listed.</p> : null}
        </div>
      ) : null}
    </div>
  );
}

/** Reads `?at=` from the address: one of our ids, a PlacesGH id, or a latitude and longitude with a name. */
export async function foundFromAddress(places: Map<string, MapPlace>, towns: MapTown[]): Promise<Found | null> {
  const s = new URLSearchParams(window.location.search);
  const at = s.get("at");
  if (!at) return null;
  const ours = places.get(at);
  if (ours) return { type: "ours", key: ours.id, place: ours, lat: ours.lat, lng: ours.lng };
  if (at.startsWith("gh_pl_")) {
    const p = await placeById(at).catch(() => null);
    return p ? { type: "pg", key: p.id, place: p, lat: p.location.lat, lng: p.location.lng } : null;
  }
  const m = at.match(/^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  const name = s.get("name") ?? "This spot";
  const ourTown = towns.find((t) => fold(t.name) === fold(name) && metres(t, { lat, lng }) < 8000);
  return { type: "town", key: at, name, line: s.get("line") ?? ourTown?.kind ?? "A place in Ghana", href: ourTown?.href, lat, lng };
}

/** Writes the chosen place into the address, so the view can be shared. */
export function writeAddress(f: Found | null) {
  const u = new URL(window.location.href);
  u.searchParams.delete("at");
  u.searchParams.delete("name");
  u.searchParams.delete("line");
  if (f) {
    u.searchParams.set("at", f.key);
    if (f.type === "town") {
      u.searchParams.set("name", f.name);
      u.searchParams.set("line", f.line);
    }
  }
  window.history.replaceState(window.history.state, "", u);
}
