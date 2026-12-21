/**
 * Ghana Commons — Multi-Engine Deep Web Research Runner
 *
 * Runs Exa, Parallel, Firecrawl, and TinyFish concurrently using keys in .env
 * and writes structured research bundles into data/crawled/ for editorial
 * verification and curation into data/*.json.
 */

import fs from "node:fs";
import path from "node:path";

function loadEnv(): Record<string, string> {
  const env: Record<string, string> = {};
  for (const file of [".env", ".env.local"]) {
    const p = path.join(process.cwd(), file);
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, "utf8").split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, "");
      if (k && v) env[k] = v;
    }
  }
  return { ...env, ...(process.env as Record<string, string>) };
}

const OUT_DIR = path.join(process.cwd(), "data", "crawled");
fs.mkdirSync(OUT_DIR, { recursive: true });

async function runExa(apiKey: string) {
  const queries = [
    {
      id: "archives",
      q: "open access digital archive Ghana history culture photography audio British Library EAP Accra Archive Si Hene Nubuke",
    },
    {
      id: "northern-heritage",
      q: "Northern Ghana Upper West Upper East North East heritage Nalerigu Defence Wall Gwollu wall Navrongo mud cathedral Kobine Kakube Golib Fao festival Dagaaba gyil",
    },
    {
      id: "middle-belt-heritage",
      q: "Bono Bono East Ahafo Oti Western North Ghana culture Apoo festival Techiman Begho Bono Manso Sefwi Alluolue Eluo festival Krachi Buem Amu festival",
    },
    {
      id: "music-rhythms",
      q: "Ghanaian traditional music rhythms instruments Apatampa Gome Kete Kologo Gyil Atumpan Highlife palm wine archive",
    },
    {
      id: "textiles-craft",
      q: "Ghanaian traditional crafts Ewe Kete Adanudo Fante Asafo posuban shrines Akan goldweights metrology damma pereguan Bolga basketry",
    },
    {
      id: "names-proverbs",
      q: "Ghanaian naming systems onomastics proverbs Akan Ga Ewe Dagbani Dagaare Krobo Nzema Frafra birth order twin names",
    },
  ];

  const results: Record<string, unknown> = {};
  await Promise.all(
    queries.map(async ({ id, q }) => {
      try {
        const res = await fetch("https://api.exa.ai/search", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": apiKey,
          },
          body: JSON.stringify({
            query: q,
            type: "auto",
            numResults: 8,
            contents: {
              text: { maxCharacters: 1400 },
              highlights: { numSentences: 3 },
            },
          }),
        });
        const data = await res.json();
        results[id] = { status: res.status, count: data.results?.length ?? 0, results: data.results ?? data };
        console.log(`  [Exa] ${id}: HTTP ${res.status} (${data.results?.length ?? 0} results)`);
      } catch (err) {
        results[id] = { error: String(err) };
        console.error(`  [Exa] ${id} error:`, err);
      }
    })
  );

  fs.writeFileSync(path.join(OUT_DIR, "exa-research.json"), JSON.stringify(results, null, 2));
}

async function runParallel(apiKey: string) {
  const tasks = [
    {
      id: "underrepresented-regions",
      objective:
        "Find verified Ghanaian festivals, traditional foods, dances, and historic sites in Bono, Bono East, Ahafo, Oti, North East, Western North, and Upper West regions with exact towns, months, and ethnic groups.",
      queries: [
        "Apoo festival Techiman Wenchi Kwafie Bono Ghana",
        "Alluolue Eluo festival Sefwi Western North Ghana",
        "Kobine Lawra Kakube Nandom Gwollu Upper West Ghana",
        "Nalerigu Defence Wall Gambaga Mamprugu North East Ghana",
        "Buem Amu rice festival Krachi Oti Region Ghana",
      ],
    },
    {
      id: "external-archives",
      objective:
        "Find authoritative open digital archives, museums, photography collections, audio archives, and language repositories focused on Ghanaian history and culture with live URLs.",
      queries: [
        "British Library Endangered Archives Programme Ghana collections",
        "Ghana historical photography archive Deo Gratias James Barnor",
        "University of Ghana Institute of African Studies digital archive audio",
        "Ghanaian Highlife music digital archive preservation",
      ],
    },
    {
      id: "culinary-heritage",
      objective:
        "Find authentic regional Ghanaian dishes and indigenous ingredients across Northern, Volta, Coastal, and Forest regions with local language names and preparation details.",
      queries: [
        "Traditional Northern Ghana foods Tubani Wasawasa Tuo Zaafi Pito Dawadawa",
        "Traditional Ghanaian dishes Omo Tuo Konkonte Ampesi Red-Red Kelewele Sobolo",
      ],
    },
    {
      id: "architecture-unesco",
      objective:
        "Find historic architecture, forts, castles, palaces, and UNESCO World Heritage and Tentative List sites in Ghana with dates, towns, and coordinates.",
      queries: [
        "UNESCO World Heritage Tentative List Ghana Navrongo Cathedral Nzulezu Tongo Hills",
        "Ghana historic forts castles Fort Prinzenstein Keta Fort Metal Cross Dixcove Ussher Fort Osu Castle",
      ],
    },
  ];

  const results: Record<string, unknown> = {};
  await Promise.all(
    tasks.map(async (task) => {
      try {
        let res = await fetch("https://api.parallel.ai/v1beta/search", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": apiKey,
            "parallel-beta": "search-extract-2025-10-10",
          },
          body: JSON.stringify({
            objective: task.objective,
            search_queries: task.queries,
            max_results: 8,
            max_chars_per_result: 1200,
          }),
        });
        if (!res.ok) {
          res = await fetch("https://api.parallel.ai/v1/search", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-api-key": apiKey,
            },
            body: JSON.stringify({
              objective: task.objective,
              search_queries: task.queries,
            }),
          });
        }
        const data = await res.json();
        results[task.id] = { status: res.status, data };
        console.log(`  [Parallel] ${task.id}: HTTP ${res.status}`);
      } catch (err) {
        results[task.id] = { error: String(err) };
        console.error(`  [Parallel] ${task.id} error:`, err);
      }
    })
  );

  fs.writeFileSync(path.join(OUT_DIR, "parallel-research.json"), JSON.stringify(results, null, 2));
}

async function runFirecrawl(apiKey: string) {
  const urls = [
    { id: "unesco-ghana", url: "https://whc.unesco.org/en/statesparties/gh" },
    { id: "ghanaiansymbols", url: "https://ghanaiansymbols.org/" },
    { id: "accra-archive", url: "https://www.accraarchive.com/" },
    { id: "sihene", url: "https://www.sihene.com/" },
    { id: "nubuke", url: "https://www.nubukefoundation.org/" },
    { id: "kente-registry", url: "https://www.kenteregistry.org/" },
  ];

  const results: Record<string, unknown> = {};
  await Promise.all(
    urls.map(async ({ id, url }) => {
      try {
        const res = await fetch("https://api.firecrawl.dev/v1/scrape", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            url,
            formats: ["markdown"],
            onlyMainContent: true,
          }),
        });
        const data = await res.json();
        const md: string = data?.data?.markdown ?? "";
        results[id] = {
          status: res.status,
          url,
          title: data?.data?.metadata?.title ?? "",
          description: data?.data?.metadata?.description ?? "",
          markdownPreview: md.slice(0, 4500),
          totalChars: md.length,
        };
        console.log(`  [Firecrawl] ${id}: HTTP ${res.status} (${md.length} chars)`);
      } catch (err) {
        results[id] = { url, error: String(err) };
        console.error(`  [Firecrawl] ${id} error:`, err);
      }
    })
  );

  fs.writeFileSync(path.join(OUT_DIR, "firecrawl-research.json"), JSON.stringify(results, null, 2));
}

async function runTinyFish(apiKey: string) {
  const results: Record<string, unknown> = {};

  // 1. TinyFish Fetch on Ghana Museums & British Library EAP Ghana
  try {
    const fetchRes = await fetch("https://api.fetch.tinyfish.ai/v1/fetch", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": apiKey,
      },
      body: JSON.stringify({
        urls: [
          "https://ghanamuseums.org/",
          "https://eap.bl.uk/search/site/ghana",
        ],
        format: "markdown",
      }),
    });
    const text = await fetchRes.text();
    results.fetch = { status: fetchRes.status, body: text.slice(0, 6000) };
    console.log(`  [TinyFish Fetch] HTTP ${fetchRes.status}`);
  } catch (err) {
    results.fetch = { error: String(err) };
    console.error("  [TinyFish Fetch] error:", err);
  }

  // 2. TinyFish Search on Ghanaian cultural heritage
  try {
    const searchRes = await fetch(
      `https://api.search.tinyfish.ai/v1/search?q=${encodeURIComponent(
        "Ghana cultural festivals Upper West Bono East Oti North East heritage archives"
      )}`,
      {
        headers: {
          "X-API-Key": apiKey,
          Accept: "application/json",
        },
      }
    );
    const text = await searchRes.text();
    results.search = { status: searchRes.status, body: text.slice(0, 6000) };
    console.log(`  [TinyFish Search] HTTP ${searchRes.status}`);
  } catch (err) {
    results.search = { error: String(err) };
    console.error("  [TinyFish Search] error:", err);
  }

  fs.writeFileSync(path.join(OUT_DIR, "tinyfish-research.json"), JSON.stringify(results, null, 2));
}

async function main() {
  const env = loadEnv();
  console.log("Starting multi-engine deep research across Exa, Parallel, Firecrawl, and TinyFish...\n");

  await Promise.all([
    env.EXA_API_KEY ? runExa(env.EXA_API_KEY) : console.log("Skipping Exa (no key)"),
    env.PARALLEL_API_KEY ? runParallel(env.PARALLEL_API_KEY) : console.log("Skipping Parallel (no key)"),
    env.FIRECRAWL_API_KEY ? runFirecrawl(env.FIRECRAWL_API_KEY) : console.log("Skipping Firecrawl (no key)"),
    env.TINYFISH_API_KEY ? runTinyFish(env.TINYFISH_API_KEY) : console.log("Skipping TinyFish (no key)"),
  ]);

  console.log("\n✅ Deep research complete. Outputs saved under data/crawled/");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
