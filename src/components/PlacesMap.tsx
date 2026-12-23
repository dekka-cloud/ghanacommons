"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import type { GeoJSONSource, Map as MlMap, Marker, StyleSpecification } from "maplibre-gl";
import { GEO } from "@/lib/geo";
import { srcSet, thumb } from "@/lib/photo";
import { onestGlyphs } from "@/lib/map-glyphs";
import {
  categoryWord,
  distanceWords,
  kindOf,
  LAYERS,
  metres,
  nearby,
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

/** Turns the drawn region outlines back into longitude and latitude, so the street map can carry the same drawing. */
function outlines() {
  const { lonMin, latMax, cosLat, scale } = GEO.projection;
  const ring = (d: string) =>
    d
      .split("Z")
      .map((part) =>
        Array.from(part.matchAll(/[ML]\s*(-?[\d.]+)[ ,](-?[\d.]+)/g)).map((m) => [
          Math.round((Number(m[1]) / (cosLat * scale) + lonMin) * 1e5) / 1e5,
          Math.round((latMax - Number(m[2]) / scale) * 1e5) / 1e5,
        ]),
      )
      .filter((r) => r.length > 2)
      .map((r) => [...r, r[0]]);
  return {
    regions: {
      type: "FeatureCollection" as const,
      features: Object.entries(GEO.regions).map(([id, r]) => ({ type: "Feature" as const, properties: { id }, geometry: { type: "MultiLineString" as const, coordinates: ring(r.d) } })),
    },
    lake: {
      type: "FeatureCollection" as const,
      features: [{ type: "Feature" as const, properties: {}, geometry: { type: "Polygon" as const, coordinates: ring(GEO.lake.d) } }],
    },
  };
}

function circle(lat: number, lng: number, r: number, steps = 120): number[][] {
  const out: number[][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    out.push([lng + (r / (111320 * Math.cos((lat * Math.PI) / 180))) * Math.cos(t), lat + (r / 110574) * Math.sin(t)]);
  }
  return out;
}

const STEPS = [100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000];
/** Three round distances that fit inside the view, such as 500 m, 1 km and 2 km. */
function ringsFor(reach: number): number[] {
  const i = STEPS.filter((s) => s <= reach * 0.96).length - 1;
  return STEPS.slice(Math.max(0, i - 2), i + 1);
}

/** The zoom at which `reach` metres from the centre fill most of the shorter side of the map. */
function zoomFor(lat: number, reach: number, el: HTMLElement): number {
  const px = Math.min(el.clientWidth, el.clientHeight) * 0.43;
  const z = Math.log2((156543.03 * Math.cos((lat * Math.PI) / 180) * px) / reach);
  return Math.max(9.5, Math.min(16.2, z));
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

const fadeIn = (from: number, to: number, top = 1) => ["interpolate", ["linear"], ["zoom"], from, 0, to, top] as unknown as number;

function styleFor(p: Palette, geo: ReturnType<typeof outlines>, data: { ours: GeoJSON.FeatureCollection; pen: GeoJSON.FeatureCollection; rings: GeoJSON.FeatureCollection; sweep: GeoJSON.FeatureCollection }): StyleSpecification {
  const road = (t: number) => mix(p.ink, p.bg, t);
  const name = ["coalesce", ["get", "name:latin"], ["get", "name"]] as unknown as string;
  return {
    version: 8,
    glyphs: "onest://{fontstack}/{range}.pbf",
    sources: {
      omt: { type: "vector", url: "https://tiles.openfreemap.org/planet" },
      regions: { type: "geojson", data: geo.regions },
      lake: { type: "geojson", data: geo.lake },
      ours: { type: "geojson", data: data.ours },
      pen: { type: "geojson", data: data.pen, lineMetrics: true },
      rings: { type: "geojson", data: data.rings },
      sweep: { type: "geojson", data: data.sweep },
    },
    layers: [
      { id: "paper", type: "background", paint: { "background-color": rgb(p.bg) } },
      { id: "wood", type: "fill", source: "omt", "source-layer": "landcover", minzoom: 7.5, filter: ["in", ["get", "class"], ["literal", ["wood", "grass", "farmland"]]], paint: { "fill-color": rgb(p.wash), "fill-opacity": fadeIn(7.5, 10, 0.7) } },
      { id: "park", type: "fill", source: "omt", "source-layer": "park", minzoom: 7.5, paint: { "fill-color": rgb(p.wash), "fill-opacity": fadeIn(7.5, 10) } },
      { id: "water", type: "fill", source: "omt", "source-layer": "water", minzoom: 7.5, paint: { "fill-color": mix(p.faint, p.bg, 0.62), "fill-opacity": fadeIn(7.5, 9.5) } },
      { id: "river", type: "line", source: "omt", "source-layer": "waterway", minzoom: 9, paint: { "line-color": mix(p.faint, p.bg, 0.8), "line-width": ["interpolate", ["linear"], ["zoom"], 9, 0.5, 15, 2] as unknown as number, "line-opacity": fadeIn(9, 10.5) } },
      { id: "lake", type: "fill", source: "lake", maxzoom: 10, paint: { "fill-color": mix(p.faint, p.bg, 0.62), "fill-opacity": ["interpolate", ["linear"], ["zoom"], 7.5, 1, 9.5, 0] as unknown as number } },
      { id: "building", type: "fill", source: "omt", "source-layer": "building", minzoom: 14, paint: { "fill-color": mix(p.ink, p.bg, 0.06), "fill-opacity": fadeIn(14, 15.5) } },
      {
        id: "rail",
        type: "line",
        source: "omt",
        "source-layer": "transportation",
        minzoom: 10,
        filter: ["==", ["get", "class"], "rail"],
        paint: { "line-color": road(0.3), "line-width": 0.8, "line-dasharray": [3, 3], "line-opacity": fadeIn(10, 11.5) },
      },
      {
        id: "street",
        type: "line",
        source: "omt",
        "source-layer": "transportation",
        minzoom: 11.5,
        filter: ["in", ["get", "class"], ["literal", ["minor", "service", "track"]]],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": road(0.13), "line-width": ["interpolate", ["exponential", 1.6], ["zoom"], 12, 0.4, 17, 5] as unknown as number, "line-opacity": fadeIn(11.5, 13) },
      },
      {
        id: "road",
        type: "line",
        source: "omt",
        "source-layer": "transportation",
        minzoom: 7.5,
        filter: ["in", ["get", "class"], ["literal", ["primary", "secondary", "tertiary"]]],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": road(0.24), "line-width": ["interpolate", ["exponential", 1.5], ["zoom"], 8, 0.4, 17, 7] as unknown as number, "line-opacity": fadeIn(7.5, 9.5) },
      },
      {
        id: "highway",
        type: "line",
        source: "omt",
        "source-layer": "transportation",
        minzoom: 7.5,
        filter: ["in", ["get", "class"], ["literal", ["motorway", "trunk"]]],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": road(0.36), "line-width": ["interpolate", ["exponential", 1.5], ["zoom"], 7.5, 0.6, 17, 9] as unknown as number, "line-opacity": fadeIn(7.5, 9) },
      },
      {
        id: "border",
        type: "line",
        source: "omt",
        "source-layer": "boundary",
        minzoom: 8,
        filter: ["==", ["get", "admin_level"], 2],
        paint: { "line-color": road(0.45), "line-width": 1, "line-dasharray": [4, 3], "line-opacity": fadeIn(8, 9.5) },
      },
      {
        id: "region",
        type: "line",
        source: "regions",
        maxzoom: 12,
        layout: { "line-join": "round" },
        paint: { "line-color": mix(p.ink, p.bg, 0.3), "line-width": 1, "line-opacity": ["interpolate", ["linear"], ["zoom"], 8, 1, 11, 0] as unknown as number },
      },
      {
        id: "rings",
        type: "line",
        source: "rings",
        paint: { "line-color": mix(p.ink, p.bg, 0.22), "line-width": 1, "line-opacity": ["coalesce", ["get", "o"], 1] as unknown as number },
      },
      {
        id: "sweep",
        type: "line",
        source: "sweep",
        paint: { "line-color": rgb(p.accent), "line-width": 1.2, "line-opacity": ["coalesce", ["get", "o"], 1] as unknown as number },
      },
      {
        id: "road-name",
        type: "symbol",
        source: "omt",
        "source-layer": "transportation_name",
        minzoom: 14.5,
        layout: { "symbol-placement": "line", "text-field": name, "text-font": ["Onest Regular"], "text-size": 11.5, "text-letter-spacing": 0.01 },
        paint: { "text-color": rgb(p.dim), "text-halo-color": rgb(p.bg), "text-halo-width": 1.6 },
      },
      {
        id: "ring-label",
        type: "symbol",
        source: "rings",
        filter: ["has", "label"],
        layout: { "text-field": ["get", "label"] as unknown as string, "text-font": ["Onest Regular"], "text-size": 12, "text-anchor": "bottom", "text-offset": [0, -0.2], "text-allow-overlap": false },
        paint: { "text-color": rgb(p.mute), "text-halo-color": rgb(p.bg), "text-halo-width": 2, "text-opacity": ["coalesce", ["get", "o"], 1] as unknown as number },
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
          "text-size": ["interpolate", ["linear"], ["zoom"], 8, ["match", ["get", "class"], "city", 13, 12], 14, ["match", ["get", "class"], "city", 18, "town", 16, 12.5]] as unknown as number,
          "symbol-sort-key": ["match", ["get", "class"], "city", 0, "town", 1, "village", 2, 3] as unknown as number,
          "text-max-width": 8,
          "text-padding": 6,
        },
        paint: {
          "text-color": ["match", ["get", "class"], ["city", "town"], rgb(p.mute), rgb(p.dim)] as unknown as string,
          "text-halo-color": rgb(p.bg),
          "text-halo-width": 2,
          "text-opacity": ["step", ["zoom"], 0, 8, ["match", ["get", "class"], "city", 1, 0], 9.5, ["match", ["get", "class"], ["city", "town"], 1, 0], 12, ["match", ["get", "class"], ["neighbourhood"], 0, 1], 14, 1] as unknown as number,
        },
      },
      {
        id: "pen",
        type: "line",
        source: "pen",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": rgb(p.ink), "line-width": 1.6, "line-opacity": 1, "line-opacity-transition": { duration: 900, delay: 0 } },
      },
      {
        id: "ours",
        type: "symbol",
        source: "ours",
        layout: {
          "icon-image": ["concat", "k-", ["get", "kind"]] as unknown as string,
          "icon-anchor": "bottom",
          "icon-size": ["interpolate", ["linear"], ["zoom"], 6, 0.74, 9, 0.86, 14, 1] as unknown as number,
          "icon-padding": 1,
          "symbol-sort-key": ["get", "rank"] as unknown as number,
          "text-field": ["step", ["zoom"], "", 12.5, ["get", "name"]] as unknown as string,
          "text-font": ["Onest Medium"],
          "text-size": 13,
          "text-anchor": "left",
          "text-offset": [1.1, -0.9],
          "text-optional": true,
          "text-max-width": 10,
        },
        paint: { "text-color": rgb(p.ink), "text-halo-color": rgb(p.bg), "text-halo-width": 2 },
      },
      {
        id: "ours-on",
        type: "symbol",
        source: "ours",
        filter: ["==", ["get", "id"], ""],
        layout: {
          "icon-image": ["concat", "a-", ["get", "kind"]] as unknown as string,
          "icon-anchor": "bottom",
          "icon-size": ["interpolate", ["linear"], ["zoom"], 6, 1.05, 14, 1.4] as unknown as number,
          "icon-allow-overlap": true,
          "text-allow-overlap": true,
          "text-field": ["get", "name"] as unknown as string,
          "text-font": ["Onest Medium"],
          "text-size": 15,
          "text-anchor": "left",
          "text-offset": [1.3, -1.1],
        },
        paint: { "text-color": rgb(p.ink), "text-halo-color": rgb(p.bg), "text-halo-width": 2.4 },
      },
    ],
  };
}

/** Draws every place mark twice, in ink and in the accent, as images the map can stamp. */
async function stamp(map: MlMap, p: Palette) {
  const kinds = Object.keys(PLACE_KINDS) as PlaceKind[];
  await Promise.all(
    kinds.flatMap((k) =>
      (["k", "a"] as const).map(async (tone) => {
        const { d, hi } = PLACE_KINDS[k];
        const body = tone === "k" ? rgb(p.ink) : rgb(p.accent);
        const pick = tone === "k" ? rgb(p.accent) : rgb(p.ink);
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

const EMPTY: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };
const SWEEP_MS = 1500;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const calm = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
  const markers = useRef<Map<string, Marker>>(new Map());
  const data = useRef({ ours: EMPTY, pen: EMPTY, rings: EMPTY, sweep: EMPTY });
  const geo = useMemo(outlines, []);
  const [ready, setReady] = useState(false);
  const [layers, setLayers] = useState<LayerKey[]>(["sights"]);
  const [near, setNear] = useState<Near[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [lit, setLit] = useState<string | null>(null);
  const [reach, setReach] = useState(0);
  const [theme, setTheme] = useState(0);
  const [litNear, setLitNear] = useState<string | null>(null);
  const chosen = useRef<Marker | null>(null);
  const flight = useRef(0);
  const byId = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);

  data.current.ours = useMemo(
    () => ({
      type: "FeatureCollection",
      features: places.map((p, i) => ({ type: "Feature", properties: { id: p.id, kind: p.kind, name: p.name, rank: p.photos.length ? i : 1000 + i }, geometry: { type: "Point", coordinates: [p.lng, p.lat] } })),
    }),
    [places],
  );

  const setSource = useCallback((id: "pen" | "rings" | "sweep", fc: GeoJSON.FeatureCollection) => {
    data.current[id] = fc;
    (map.current?.getSource(id) as GeoJSONSource | undefined)?.setData(fc);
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
        style: styleFor(palette, geo, data.current),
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
        fadeDuration: 180,
        locale: { "CooperativeGesturesHandler.MobileHelpText": "Use two fingers to move the map", "CooperativeGesturesHandler.WindowsHelpText": "Hold Ctrl and scroll to zoom the map", "CooperativeGesturesHandler.MacHelpText": "Hold ⌘ and scroll to zoom the map" },
      });
      m.touchZoomRotate.disableRotation();
      map.current = m;
      m.on("styleimagemissing", () => undefined);
      await stamp(m, palette);
      m.on("load", () => !dead && setReady(true));
      m.on("mousemove", "ours", (e) => {
        const id = e.features?.[0]?.properties?.id as string | undefined;
        m.getCanvas().style.cursor = id ? "pointer" : "";
        setLit(id ?? null);
      });
      m.on("mouseleave", "ours", () => {
        m.getCanvas().style.cursor = "";
        setLit(null);
      });
      m.on("click", "ours", (e) => {
        const id = e.features?.[0]?.properties?.id as string | undefined;
        const p = id ? byId.get(id) : undefined;
        if (p) onFound({ type: "ours", key: p.id, place: p, lat: p.lat, lng: p.lng });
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
        m.setStyle(styleFor(next, geo, data.current), { diff: true });
        await stamp(m, next);
        m.setPaintProperty("pen", "line-opacity", 0);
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
    // The map is made once; its handlers read the latest values through refs and stable callbacks.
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
    // The street map's own label for a town would sit on top of the name of the town that was found.
    m.setFilter("town", ["all", ["in", ["get", "class"], ["literal", ["city", "town", "village", "suburb", "neighbourhood"]]], ["!=", ["coalesce", ["get", "name:latin"], ["get", "name"]], found?.type === "town" ? found.name : ""]]);
  }, [ready, kind, hover, lit, litNear, found, theme, byId]);

  /* On a phone the map sits above the list, so bring it into view when something is chosen. */
  useEffect(() => {
    const el = box.current?.parentElement;
    if (!found || !el) return;
    const r = el.getBoundingClientRect();
    if (r.top < -r.height * 0.4 || r.top > window.innerHeight * 0.6) el.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" });
  }, [found]);

  /* Flying to whatever was found, with the pen line and the rings. */
  useEffect(() => {
    const m = map.current;
    const el = box.current;
    if (!m || !el || !ready) return;
    const id = ++flight.current;
    const ctrl = new AbortController();
    markers.current.forEach((mk) => mk.remove());
    markers.current.clear();
    chosen.current?.remove();
    chosen.current = null;
    setSource("rings", EMPTY);
    setSource("sweep", EMPTY);
    setNear([]);
    setFailed(false);
    if (!found) {
      setSource("pen", EMPTY);
      m.fitBounds(GHANA, { padding: 28, duration: calm() ? 0 : 1800, essential: true });
      return () => ctrl.abort();
    }
    const to = { lat: found.lat, lng: found.lng };
    const ours: Near[] = places
      .filter((p) => !(found.type === "ours" && p.id === found.key))
      .map((p) => ({ key: p.id, name: p.name, kind: p.kind, line: `${PLACE_KINDS[p.kind].one}, ${p.town}`, lat: p.lat, lng: p.lng, d: metres(to, p), layer: "ours" as const, ours: p }))
      .filter((n) => n.d < 30000)
      .sort((a, b) => a.d - b.d);
    setLoading(true);
    const theirs = Promise.all(layers.map((l) => nearby(l, to.lat, to.lng, ctrl.signal).then((list) => list.map((p) => ({ p, l })))))
      .then((lists) => lists.flat())
      .catch((e) => {
        if (!ctrl.signal.aborted) setFailed(true);
        if (!ctrl.signal.aborted) console.warn(e);
        return [] as Array<{ p: PgPlace; l: LayerKey }>;
      });
    const merge = (got: Array<{ p: PgPlace; l: LayerKey }>): Near[] => {
      const seen: Near[] = [...ours];
      const out: Near[] = [];
      for (const { p, l } of got) {
        if (found.type === "pg" && p.id === found.key) continue;
        const at = { lat: p.location.lat, lng: p.location.lng };
        const words = fold(p.name).split(/\W+/).filter((w) => w.length > 3);
        // The same building listed twice, once by us and once by PlacesGH, or twice by PlacesGH.
        const twin = (n: { lat: number; lng: number; name: string }) => metres(n, at) < 350 && (fold(n.name) === fold(p.name) || words.some((w) => fold(n.name).includes(w)));
        if (seen.some(twin) || (found.type !== "town" && twin({ ...to, name: nameOf(found) }))) continue;
        const n: Near = { key: p.id, name: p.name, kind: kindOf(p), line: categoryWord(p.category), lat: at.lat, lng: at.lng, d: p.distance_m ?? metres(to, at), layer: l, pg: p };
        seen.push(n);
        out.push(n);
      }
      return [...ours, ...out].sort((a, b) => a.d - b.d);
    };
    (async () => {
      // Wait a moment for the neighbours, since how far they spread decides how close the map comes in.
      const early = await Promise.race([theirs, new Promise<null>((r) => setTimeout(() => r(null), 900))]);
      if (id !== flight.current) return;
      const first = merge(early ?? []);
      const sights = first.filter((n) => n.layer === "ours" || n.layer === "sights");
      const span = (sights[Math.min(7, sights.length - 1)]?.d ?? 2500) * 1.12;
      // A town is seen with its surroundings, so the view opens wider than it does for a single building.
      const far = Math.max(found.type === "town" ? 2600 : 650, Math.min(14000, span));
      setReach(far);
      const zoom = zoomFor(to.lat, far, el);
      const from = m.getCenter();
      const still = calm();
      const dist = metres({ lat: from.lat, lng: from.lng }, to);
      const duration = still ? 0 : Math.max(1700, Math.min(3600, 1500 + Math.log2(1 + dist / 800) * 230));
      // The pen draws a line from where the map was to the place while the map travels.
      if (!still && dist > 1500) {
        m.setPaintProperty("pen", "line-opacity", 1);
        const start = performance.now();
        const draw = (now: number) => {
          if (id !== flight.current) return;
          const t = Math.min(1, (now - start) / (duration * 0.72));
          const e = easeInOut(t);
          setSource("pen", { type: "FeatureCollection", features: [{ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [[from.lng, from.lat], [from.lng + (to.lng - from.lng) * e, from.lat + (to.lat - from.lat) * e]] } }] });
          if (t < 1) requestAnimationFrame(draw);
        };
        requestAnimationFrame(draw);
      } else setSource("pen", EMPTY);
      m.flyTo({ center: [to.lng, to.lat], zoom, duration, curve: 1.55, essential: true, easing: easeInOut, padding: { top: 0, bottom: 0, left: 0, right: 0 } });
      await new Promise<void>((r) => (duration ? m.once("moveend", () => r()) : r()));
      if (id !== flight.current) return;
      m.setPaintProperty("pen", "line-opacity", 0);
      setTimeout(() => id === flight.current && setSource("pen", EMPTY), 1000);
      const ml = lib.current;
      if (ml) {
        const k = PLACE_KINDS[found.type === "ours" ? found.place.kind : found.type === "pg" ? kindOf(found.place) : "village"];
        const pin = document.createElement("div");
        pin.className = "chosen-mark";
        pin.innerHTML = `<svg viewBox="0 -0.5 24 22.5" aria-hidden="true"><path d="${k.d}" fill-rule="evenodd"/>${k.hi ? `<path class="hi" d="${k.hi}"/>` : ""}</svg><span>${nameOf(found).replace(/[<&>]/g, "")}</span>`;
        chosen.current = new ml.Marker({ element: pin, anchor: "bottom" }).setLngLat([to.lng, to.lat]).addTo(m);
      }
      const all = merge(early ?? (await theirs));
      if (id !== flight.current) return;
      setNear(all);
      setLoading(false);
      sweep(id, to, far, all, still);
      if (!early) return;
      const late = merge(await theirs);
      if (id !== flight.current || late.length === all.length) return;
      setNear(late);
      place(late.filter((n) => !all.some((a) => a.key === n.key)), far, true);
    })();
    return () => ctrl.abort();
    // `layers` changes are handled by the effect below, so a new layer adds marks without a second flight.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [found, ready]);

  /* Switching a layer on or off around the same place. */
  const firstLayers = useRef(true);
  useEffect(() => {
    if (firstLayers.current) {
      firstLayers.current = false;
      return;
    }
    if (!found || !ready) return;
    const ctrl = new AbortController();
    const to = { lat: found.lat, lng: found.lng };
    const have = new Set(near.map((n) => n.layer));
    const add = layers.filter((l) => !have.has(l));
    const keep = near.filter((n) => n.layer === "ours" || layers.includes(n.layer as LayerKey));
    for (const n of near) {
      if (keep.includes(n)) continue;
      markers.current.get(n.key)?.remove();
      markers.current.delete(n.key);
    }
    setNear(keep);
    if (!add.length) return () => ctrl.abort();
    setLoading(true);
    Promise.all(add.map((l) => nearby(l, to.lat, to.lng, ctrl.signal).then((list) => list.map((p) => ({ p, l })))))
      .then((lists) => {
        const fresh: Near[] = lists
          .flat()
          .filter(({ p }) => !keep.some((n) => n.key === p.id))
          .map(({ p, l }) => ({ key: p.id, name: p.name, kind: kindOf(p), line: categoryWord(p.category), lat: p.location.lat, lng: p.location.lng, d: p.distance_m ?? metres(to, { lat: p.location.lat, lng: p.location.lng }), layer: l, pg: p }));
        setNear([...keep, ...fresh].sort((a, b) => a.d - b.d));
        place(fresh, reach || 3000, true);
      })
      .catch(() => !ctrl.signal.aborted && setFailed(true))
      .finally(() => !ctrl.signal.aborted && setLoading(false));
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layers]);

  /** Sets a mark on the map for each neighbour, timed to appear as the sweeping ring passes it. */
  const place = useCallback(
    (list: Near[], far: number, now = false) => {
      const ml = lib.current;
      const m = map.current;
      if (!ml || !m) return;
      for (const n of list) {
        // Our own places stay in the symbol layer, which sets their names clear of one another.
        if (n.layer === "ours" || markers.current.has(n.key)) continue;
        const el = document.createElement("button");
        el.type = "button";
        el.className = "near-mark";
        el.dataset.key = n.key;
        const t = now ? 0 : n.d >= far ? 1 : 1 - Math.cbrt(1 - n.d / far);
        el.style.setProperty("--delay", `${Math.round(t * SWEEP_MS)}ms`);
        el.setAttribute("aria-label", `${n.name}, ${lower(n.line)}, ${distanceWords(n.d)} away`);
        const k = PLACE_KINDS[n.kind];
        el.innerHTML = `<svg viewBox="0 -0.5 24 22.5" aria-hidden="true"><path d="${k.d}" fill-rule="evenodd"/>${k.hi ? `<path class="hi" d="${k.hi}"/>` : ""}</svg><span>${n.name.replace(/[<&>]/g, "")}</span>`;
        el.addEventListener("click", () => {
          if (n.ours) onFound({ type: "ours", key: n.key, place: n.ours, lat: n.lat, lng: n.lng });
          else if (n.pg) onFound({ type: "pg", key: n.key, place: n.pg, lat: n.lat, lng: n.lng });
        });
        el.addEventListener("pointerenter", () => setLitNear(n.key));
        el.addEventListener("pointerleave", () => setLitNear(null));
        markers.current.set(n.key, new ml.Marker({ element: el, anchor: "bottom" }).setLngLat([n.lng, n.lat]).addTo(m));
      }
    },
    [onFound],
  );

  /** A ring that sweeps out from the place, leaving three rings marked with their distance behind it. */
  const sweep = useCallback(
    (id: number, to: { lat: number; lng: number }, far: number, list: Near[], still: boolean) => {
      const radii = ringsFor(far);
      const ring = (r: number, o: number, label = true) => ({
        type: "Feature" as const,
        properties: label ? { o, label: distanceWords(r) } : { o },
        geometry: { type: "LineString" as const, coordinates: circle(to.lat, to.lng, r) },
      });
      const labelAt = (r: number, o: number) => ({ type: "Feature" as const, properties: { o, label: distanceWords(r) }, geometry: { type: "Point" as const, coordinates: [to.lng, to.lat + r / 110574] } });
      const draw = (reached: number, fade: number) =>
        setSource("rings", {
          type: "FeatureCollection",
          features: radii.filter((r) => r <= reached).flatMap((r) => [{ ...ring(r, fade, false) }, labelAt(r, fade)]),
        });
      place(list, far, still);
      if (still) {
        draw(far, 1);
        return;
      }
      const start = performance.now();
      const top = radii[radii.length - 1] * 1.04;
      const frame = (now: number) => {
        if (id !== flight.current) return;
        const t = Math.min(1, (now - start) / SWEEP_MS);
        const r = top * easeOut(t);
        draw(r, 1);
        setSource("sweep", t < 1 ? { type: "FeatureCollection", features: [ring(r, 1 - t * 0.85, false)] } : EMPTY);
        if (t < 1) requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    },
    [place, setSource],
  );

  /* Light the map mark for a row the pointer is on, and the row for a mark. */
  useEffect(() => {
    markers.current.forEach((mk, key) => mk.getElement().classList.toggle("on", key === litNear));
  }, [litNear]);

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
          Streets from{" "}
          <a className="link" href="https://www.openstreetmap.org/copyright" rel="noreferrer">
            OpenStreetMap contributors
          </a>{" "}
          by way of{" "}
          <a className="link" href="https://openfreemap.org" rel="noreferrer">
            OpenFreeMap
          </a>{" "}
          and OpenMapTiles. Places nearby from{" "}
          <a className="link" href="https://placesgh.dev" rel="noreferrer">
            PlacesGH
          </a>
          , ODbL. Region borders from geoBoundaries.
        </p>
      </div>
      <div className="a5">
        {found ? (
          <FoundPanel
            key={found.key}
            found={found}
            near={near}
            reach={reach}
            loading={loading}
            failed={failed}
            layers={layers}
            setLayers={setLayers}
            lit={litNear}
            setLit={setLitNear}
            onFound={onFound}
          />
        ) : (
          children
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ the panel */

function FoundPanel({
  found,
  near,
  reach,
  loading,
  failed,
  layers,
  setLayers,
  lit,
  setLit,
  onFound,
}: {
  found: Found;
  near: Near[];
  reach: number;
  loading: boolean;
  failed: boolean;
  layers: LayerKey[];
  setLayers: (l: LayerKey[]) => void;
  lit: string | null;
  setLit: (k: string | null) => void;
  onFound: (f: Found | null) => void;
}) {
  const [all, setAll] = useState(false);
  const ours = near.filter((n) => n.layer === "ours" && n.d <= Math.max(reach * 1.6, 4000));
  const theirs = near.filter((n) => n.layer !== "ours");
  const shown = all ? theirs : theirs.slice(0, 14);
  const photo = found.type === "ours" ? found.place.photos[0] : undefined;
  const name = nameOf(found);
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
          <p className="t-small t-mute">Listed by PlacesGH from OpenStreetMap and other open sources.</p>
        </>
      ) : (
        <>
          <p className="t-mute found-line">{found.line}.</p>
          {found.href ? (
            <p>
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
        <div className="legend" role="group" aria-label="What to show around it">
          {LAYERS.map((l) => (
            <button key={l.key} type="button" aria-pressed={layers.includes(l.key)} onClick={() => setLayers(layers.includes(l.key) ? layers.filter((x) => x !== l.key) : [...layers, l.key])}>
              <Picto kind={l.kind} size={20} />
              {l.label}
            </button>
          ))}
        </div>
        {loading && !theirs.length ? (
          <div className="rows" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="row near-row skeleton" />
            ))}
          </div>
        ) : (
          <div className="rows" aria-live="polite">
            {shown.map((n) => (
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
            ) : !loading && !theirs.length ? (
              <p className="t-small t-mute" style={{ paddingBlock: 20 }}>
                Nothing of these kinds is listed within {distanceWords(LAYERS.find((l) => layers.includes(l.key))?.radius ?? 25000)}. Switch on another kind above.
              </p>
            ) : null}
          </div>
        )}
        {shown.length < theirs.length ? (
          <button type="button" className="btn ghost" style={{ marginTop: 24 }} onClick={() => setAll(true)}>
            Show all {theirs.length}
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

const GROUPS: Record<Option["group"], string> = { ours: "In Ghana Commons", towns: "Towns and cities", more: "Other places, from PlacesGH" };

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
