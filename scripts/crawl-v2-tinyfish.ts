/**
 * Ghana Commons — Firecrawl v2 + TinyFish Deep Scrape Pass
 *
 * Uses Firecrawl v2 (/v2/scrape) on primary Ghanaian archives and
 * TinyFish (/v1/automation/run) on JS-rendered archive indexes.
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

async function runFirecrawlV2(apiKey: string) {
  const urls = [
    { id: "unesco-ghana", url: "https://whc.unesco.org/en/statesparties/gh" },
    { id: "nhoc-festivals", url: "https://nhoc.gov.gh/festivals" },
    { id: "nketia-archive", url: "https://ias.ug.edu.gh/content/jh-kwabena-nketia-archives" },
    { id: "gmmb-unesco", url: "https://gmmb.gov.gh/unesco-listed-world-heritage-properties" },
    { id: "eap-nzema", url: "https://eap.bl.uk/project/EAP722" },
    { id: "ghanaiansymbols", url: "https://ghanaiansymbols.org/" },
    { id: "accra-archive", url: "https://www.accraarchive.com/" },
    { id: "sihene", url: "https://www.sihene.com/" },
  ];

  const results: Record<string, unknown> = {};
  await Promise.all(
    urls.map(async ({ id, url }) => {
      try {
        const res = await fetch("https://api.firecrawl.dev/v2/scrape", {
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
          markdownPreview: md.slice(0, 5000),
          totalChars: md.length,
        };
        console.log(`  [Firecrawl v2] ${id}: HTTP ${res.status} (${md.length} chars)`);
      } catch (err) {
        results[id] = { url, error: String(err) };
        console.error(`  [Firecrawl v2] ${id} error:`, err);
      }
    })
  );

  fs.writeFileSync(path.join(OUT_DIR, "firecrawl-v2.json"), JSON.stringify(results, null, 2));
}

async function runTinyFishAgent(apiKey: string) {
  try {
    const res = await fetch("https://agent.tinyfish.ai/v1/automation/run", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": apiKey,
      },
      body: JSON.stringify({
        url: "https://nhoc.gov.gh/festivals",
        goal: "Extract a clean JSON list of up to 20 Ghanaian festivals from the table on this page, including festival name, traditional area, region, and month of celebration.",
        browser_profile: "lite",
      }),
    });
    const text = await res.text();
    fs.writeFileSync(
      path.join(OUT_DIR, "tinyfish-festivals.json"),
      JSON.stringify({ status: res.status, body: text.slice(0, 12000) }, null, 2)
    );
    console.log(`  [TinyFish] nhoc-festivals: HTTP ${res.status} (${text.length} bytes)`);
  } catch (err) {
    console.error("  [TinyFish] error:", err);
  }
}

async function main() {
  const env = loadEnv();
  await Promise.all([
    env.FIRECRAWL_API_KEY ? runFirecrawlV2(env.FIRECRAWL_API_KEY) : Promise.resolve(),
    env.TINYFISH_API_KEY ? runTinyFishAgent(env.TINYFISH_API_KEY) : Promise.resolve(),
  ]);
}

main();
