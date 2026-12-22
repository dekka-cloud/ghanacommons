/**
 * Tells Bing and the other IndexNow search engines which pages are new or changed, so they fetch them
 * without waiting to recrawl. ChatGPT search and Copilot draw on Bing's index.
 *
 *   npx tsx scripts/indexnow.ts                    every page in the live sitemap
 *   npx tsx scripts/indexnow.ts /lives/ /history/  only these paths
 *
 * Run it after a deploy has finished. The key is public by design: search engines check it by fetching
 * the file of the same name from the site.
 */
import fs from "node:fs";
import path from "node:path";

const HOST = "ghanacommons.org";
const SITE = `https://${HOST}`;
const keyFile = fs.readdirSync(path.join(process.cwd(), "public")).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) throw new Error("No IndexNow key file in public/.");
const key = keyFile.replace(/\.txt$/, "");
const UA = "GhanaCommonsBot/1.0 (open heritage library)";

async function main() {
  const live = await fetch(`${SITE}/${keyFile}`, { headers: { "User-Agent": UA } }).then((r) => r.text());
  if (live.trim() !== key) throw new Error(`${SITE}/${keyFile} does not serve the key yet. Deploy first.`);

  const paths = process.argv.slice(2);
  let urls: string[];
  if (paths.length) urls = paths.map((p) => (p.startsWith("http") ? p : `${SITE}${p.startsWith("/") ? p : `/${p}`}`));
  else {
    const xml = await fetch(`${SITE}/sitemap.xml`, { headers: { "User-Agent": UA } }).then((r) => r.text());
    urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  }

  // IndexNow takes up to 10,000 addresses in one request.
  for (let i = 0; i < urls.length; i += 10000) {
    const urlList = urls.slice(i, i + 10000);
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8", "User-Agent": UA },
      body: JSON.stringify({ host: HOST, key, keyLocation: `${SITE}/${keyFile}`, urlList }),
    });
    console.log(`${urlList.length} addresses sent: ${res.status} ${res.statusText}`);
    if (res.status >= 400) console.log(await res.text());
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
