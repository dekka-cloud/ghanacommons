import outlines from "../../data/region-outlines.json";

export const GEO = outlines as unknown as {
  viewBox: string;
  width: number;
  height: number;
  projection: { lonMin: number; latMax: number; cosLat: number; scale: number };
  source: Record<string, { title: string; institution: string; url: string; license: string }>;
  lake: { name: string; d: string };
  regions: Record<string, { d: string; center: [number, number] }>;
};

/** Map position for a latitude and longitude, in the outline file's own units. */
export function project(lat: number, lon: number): { x: number; y: number } {
  const { lonMin, latMax, cosLat, scale } = GEO.projection;
  return { x: Math.round((lon - lonMin) * cosLat * scale * 10) / 10, y: Math.round((latMax - lat) * scale * 10) / 10 };
}
