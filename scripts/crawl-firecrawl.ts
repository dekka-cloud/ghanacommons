/**
 * Ghana Commons — Firecrawl Deep Curation Pipeline
 *
 * Reads FIRECRAWL_API_KEY from .env.local (never committed) and crawls
 * authoritative Ghanaian heritage archives to produce structured, cited
 * draft records under data/crawled/ for editorial review.
 *
 * Usage:
 *   FIRECRAWL_API_KEY=fc-... npm run crawl
 *   npm run crawl -- --target=unesco
 */

import fs from "node:fs";
import path from "node:path";

interface CrawlTarget {
  id: string;
  label: string;
  url: string;
  pillar: string;
  prompt: string;
}

const TARGETS: CrawlTarget[] = [
  {
    id: "unesco",
    label: "UNESCO World Heritage — Ghana Properties",
    url: "https://whc.unesco.org/en/statesparties/gh",
    pillar: "places",
    prompt:
      "Extract all inscribed and tentative UNESCO heritage sites in Ghana with name, region/town, historical period, architectural significance, and exact source URL.",
  },
  {
    id: "accra-archive",
    label: "Accra Archive (building Early Accra)",
    url: "https://www.accraarchive.com/",
    pillar: "places",
    prompt:
      "Extract key essays, historical buildings, Ga naming studies, and archival collections documented on Accra Archive with exact URLs.",
  },
  {
    id: "ghanaiansymbols",
    label: "Ghanaian Symbols (Adinkra, Dzesiwo, Samai)",
    url: "https://ghanaiansymbols.org/",
    pillar: "artifacts",
    prompt:
      "Extract representative traditional Ghanaian symbols across Akan Adinkra, Ewe Dzesiwo, and Ga Samai including name, cultural group, meaning, and associated proverb.",
  },
  {
    id: "sihene",
    label: "Si Hene Cultural Centre & Archive",
    url: "https://www.sihene.com/",
    pillar: "directory",
    prompt:
      "Extract documented collections, exhibitions, textiles, chieftaincy themes, and oral-history initiatives for citation in the Ghana Commons external directory.",
  },
];

function loadEnvKey(): string | undefined {
  if (process.env.FIRECRAWL_API_KEY) return process.env.FIRECRAWL_API_KEY;
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return undefined;
  const lines = fs.readFileSync(envPath, "utf8").split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("FIRECRAWL_API_KEY=")) {
      return trimmed.slice("FIRECRAWL_API_KEY=".length).replace(/^['"]|['"]$/g, "");
    }
  }
  return undefined;
}

async function scrapeTarget(apiKey: string, target: CrawlTarget) {
  console.log(`→ Crawling [${target.id}] ${target.url} ...`);
  const res = await fetch("https://api.firecrawl.dev/v2/scrape", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      url: target.url,
      formats: ["markdown"],
      onlyMainContent: true,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Firecrawl HTTP ${res.status}: ${errText}`);
  }

  return res.json();
}

async function main() {
  const apiKey = loadEnvKey();
  if (!apiKey) {
    console.error(
      "Missing FIRECRAWL_API_KEY. Add FIRECRAWL_API_KEY=fc-... to .env.local and run `npm run crawl`."
    );
    process.exit(1);
  }

  const targetArg = process.argv.find((a) => a.startsWith("--target="))?.split("=")[1];
  const selected = targetArg
    ? TARGETS.filter((t) => t.id === targetArg)
    : TARGETS;

  if (selected.length === 0) {
    console.error(`Unknown target "${targetArg}". Valid targets: ${TARGETS.map((t) => t.id).join(", ")}`);
    process.exit(1);
  }

  const outDir = path.join(process.cwd(), "data", "crawled");
  fs.mkdirSync(outDir, { recursive: true });

  for (const target of selected) {
    try {
      const result = await scrapeTarget(apiKey, target);
      const outFile = path.join(outDir, `${target.id}.json`);
      fs.writeFileSync(
        outFile,
        JSON.stringify(
          {
            crawledAt: new Date().toISOString(),
            target,
            result,
          },
          null,
          2
        )
      );
      console.log(`  ✓ Saved structured extract to data/crawled/${target.id}.json`);
    } catch (err) {
      console.error(`  ✗ Failed [${target.id}]:`, err);
    }
  }
}

main();
