import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "data");
const OUT_DIR = path.join(process.cwd(), "public", "api", "v1");

fs.mkdirSync(OUT_DIR, { recursive: true });

const files = [
  "regions.json",
  "peoples.json",
  "naming.json",
  "artifacts.json",
  "festivals.json",
  "rhythms.json",
  "proverbs.json",
  "food.json",
  "places.json",
  "directory.json",
  "writings.json",
];

const bundle: Record<string, unknown> = {};
const endpoints: Array<{ collection: string; count: number; endpoint: string }> = [];

const everyArtifact = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "artifacts.json"), "utf8")) as Array<{ medium: string }>;

for (const file of [...files, "symbols.json"]) {
  const key = file.replace(".json", "");
  // Symbols are kept in artifacts.json and published as a file of their own.
  const data =
    key === "symbols"
      ? everyArtifact.filter((a) => a.medium === "Symbol")
      : key === "artifacts"
        ? everyArtifact.filter((a) => a.medium !== "Symbol")
        : JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), "utf8"));
  bundle[key] = data;

  const payload = {
    project: "Ghana Commons",
    homepage: "https://ghanacommons.org",
    license: "CC BY-SA 4.0 / CC0 (see individual record sources)",
    version: "v1",
    collection: key,
    count: Array.isArray(data) ? data.length : 1,
    generatedAt: new Date().toISOString(),
    data,
  };

  fs.writeFileSync(path.join(OUT_DIR, file), JSON.stringify(payload, null, 2));
  endpoints.push({
    collection: key,
    count: Array.isArray(data) ? data.length : 1,
    endpoint: `/api/v1/${file}`,
  });
}

fs.writeFileSync(
  path.join(OUT_DIR, "index.json"),
  JSON.stringify(
    {
      project: "Ghana Commons",
      homepage: "https://ghanacommons.org",
      description: "Static Open Data API for Ghanaian cultural heritage, atlas, naming systems, rhythms, proverbs, textiles, food, and curated archives.",
      license: "CC BY-SA 4.0 / CC0",
      version: "v1",
      generatedAt: new Date().toISOString(),
      endpoints,
      fullBundle: "/api/v1/all.json",
    },
    null,
    2
  )
);

fs.writeFileSync(
  path.join(OUT_DIR, "all.json"),
  JSON.stringify(
    {
      project: "Ghana Commons",
      homepage: "https://ghanacommons.org",
      license: "CC BY-SA 4.0 / CC0",
      version: "v1",
      generatedAt: new Date().toISOString(),
      collections: bundle,
    },
    null,
    2
  )
);

console.log(`✅ Built static Open Data API in public/api/v1/ (${files.length} collections + index + all.json).`);

// Each drawn symbol is also written as a file of its own, so a page of two hundred can load them as it shows them.
const GLYPH_DIR = path.join(process.cwd(), "public", "img", "symbols");
fs.rmSync(GLYPH_DIR, { recursive: true, force: true });
fs.mkdirSync(GLYPH_DIR, { recursive: true });
let glyphs = 0;
for (const a of everyArtifact as Array<{ id: string; medium: string; svgMarkup?: string }>) {
  if (a.medium !== "Symbol" || !a.svgMarkup) continue;
  const svg = a.svgMarkup.includes("xmlns=") ? a.svgMarkup : a.svgMarkup.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
  fs.writeFileSync(path.join(GLYPH_DIR, `${a.id.replace(/^art-/, "")}.svg`), svg.replace(/currentColor/g, "#000"));
  glyphs += 1;
}
console.log(`Symbol drawings written: ${glyphs}, in public/img/symbols/`);

