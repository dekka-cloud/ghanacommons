// Checks every record in the Data collection once a day and writes what it found to the media bucket as
// status/data.json, which media.ghanacommons.org serves to the site and to anyone else. For each record it notes
// whether the download link still answers and, where the source has an API, when the source last changed and the
// address to query it live. Runs on Node 22 with no dependencies; the bucket's address and keys come from the
// service's variables, as for the media proxy. The list of records is read from the site's own API.
import { createHash, createHmac } from "node:crypto";

const env = (k) => process.env[k] ?? "";
const UA = "GhanaCommonsBot/1.0 (open heritage library)";
// The records come from the live site's API, so the check always covers what the site shows today.
const DATA_URL = env("DATA_URL") || "https://ghanacommons.org/api/v1/data.json";

async function get(url, json = false) {
  const res = await fetch(url, { headers: { "user-agent": UA, accept: json ? "application/json" : "text/html,application/xhtml+xml,*/*;q=0.8" }, redirect: "follow", signal: AbortSignal.timeout(30000) });
  return { status: res.status, ok: res.ok, body: json && res.ok ? await res.json().catch(() => null) : (await res.body?.cancel(), null) };
}

const day = (s) => (s ? new Date(String(s).replace(" ", "T")).toISOString().slice(0, 10) : undefined);

/** What the source's own API says about one record, by the host its download link is on. */
const SOURCES = [
  {
    // CKAN portals: data.gov.gh and the Humanitarian Data Exchange.
    test: (u) => /^(data\.gov\.gh|data\.humdata\.org)$/.test(u.hostname) && /^\/dataset\/[^/]+/.test(u.pathname),
    async read(u) {
      const name = u.pathname.split("/")[2];
      const query = `${u.origin}/api/3/action/package_show?id=${encodeURIComponent(name)}`;
      const r = await get(query, true);
      const result = Array.isArray(r.body?.result) ? r.body.result[0] : r.body?.result;
      if (!result) return { query };
      return { query, updated: day(result.metadata_modified), files: result.resources?.length };
    },
  },
  {
    // NADA microdata catalogues: the Ghana Statistical Service and the World Bank.
    test: (u) => /^(microdata\.statsghana\.gov\.gh|microdata\.worldbank\.org)$/.test(u.hostname) && /\/catalog\/\d+/.test(u.pathname),
    async read(u) {
      const id = u.pathname.match(/\/catalog\/(\d+)/)[1];
      const query = `${u.origin}/index.php/api/catalog/${id}?id_format=id`;
      const d = (await get(query, true)).body?.dataset;
      if (!d) return { query };
      return { query, updated: day(d.changed), variables: Number(d.varcount) || undefined, access: d.data_access_type || undefined };
    },
  },
  {
    // The DHS Program: one survey, matched by its year and type in the dataset page's name.
    test: (u) => /dhsprogram\.com$/.test(u.hostname) && /_(\d{4})\.cfm/.test(u.pathname),
    async read(u) {
      const year = u.pathname.match(/_(\d{4})\.cfm/)[1];
      const named = (u.pathname.match(/[-_](DHS|MIS|AIS|SPA|KAP|OTH|Special)_/) ?? [])[1] ?? "DHS";
      const type = named === "Special" ? "OTH" : named;
      const query = `https://api.dhsprogram.com/rest/dhs/surveys?countryIds=GH&surveyYear=${year}&f=json`;
      const year_ = (await get(query, true)).body?.Data ?? [];
      const s = year_.find((x) => x.SurveyType === type) ?? year_[0] ?? null;
      return s ? { query, updated: day(s.ReleaseDate) ?? undefined, survey: s.SurveyStatus } : { query };
    },
  },
];

async function check(rec) {
  const url = rec.access?.url;
  if (!url) return null;
  const out = { url };
  try {
    // A slow site gets a second try before it counts as not answering.
    const r = await get(url).catch(() => get(url));
    out.ok = r.ok;
    out.status = r.status;
  } catch (e) {
    out.ok = false;
    out.status = 0;
    out.error = e.name === "TimeoutError" ? "no answer in 30 seconds" : "could not connect";
  }
  const u = new URL(url);
  const source = SOURCES.find((s) => s.test(u));
  if (source) {
    try {
      Object.assign(out, await source.read(u));
      // Some portals answer a script with a bot check (202, 403, 406) or are slow to answer, though the page works. When the
      // source's own API confirms the dataset is there, the link counts as working.
      if (!out.ok && [0, 202, 403, 406, 429, 503].includes(out.status) && out.updated) {
        out.ok = true;
        out.confirmedBy = "the source's API";
      }
    } catch {
      // The source's API failing is not the link failing, so the record keeps its link check.
    }
  }
  return out;
}

/* ---------------------------------------------------------------- bucket */

const sha256 = (s) => createHash("sha256").update(s).digest("hex");
const hmac = (k, s) => createHmac("sha256", k).update(s).digest();

async function put(key, body) {
  const endpoint = new URL(env("S3_ENDPOINT") || env("AWS_ENDPOINT_URL_S3"));
  const bucket = env("S3_BUCKET");
  const region = env("S3_REGION") || env("AWS_REGION") || "auto";
  const pathStyle = env("S3_FORCE_PATH_STYLE") !== "false";
  const host = pathStyle ? endpoint.host : `${bucket}.${endpoint.host}`;
  const path = pathStyle ? `/${bucket}/${key}` : `/${key}`;
  const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, "");
  const date = amzDate.slice(0, 8);
  const hash = sha256(body);
  const headers = { host, "x-amz-content-sha256": hash, "x-amz-date": amzDate };
  const names = Object.keys(headers).sort();
  const canonical = ["PUT", path, "", ...names.map((n) => `${n}:${headers[n]}`), "", names.join(";"), hash].join("\n");
  const scope = `${date}/${region}/s3/aws4_request`;
  const toSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256(canonical)].join("\n");
  const kSigning = hmac(hmac(hmac(hmac(`AWS4${env("S3_SECRET_ACCESS_KEY") || env("AWS_SECRET_ACCESS_KEY")}`, date), region), "s3"), "aws4_request");
  const signature = createHmac("sha256", kSigning).update(toSign).digest("hex");
  const keyId = env("S3_ACCESS_KEY_ID") || env("AWS_ACCESS_KEY_ID");
  const res = await fetch(`${endpoint.protocol}//${host}${path}`, {
    method: "PUT",
    headers: { ...headers, "content-type": "application/json", authorization: `AWS4-HMAC-SHA256 Credential=${keyId}/${scope}, SignedHeaders=${names.join(";")}, Signature=${signature}` },
    body,
  });
  if (!res.ok) throw new Error(`The bucket answered ${res.status} to ${key}`);
}

/* ---------------------------------------------------------------- run */

const records = (await (await fetch(DATA_URL, { headers: { "user-agent": UA } })).json()).data;
const started = new Date();
const results = {};
// Five at a time, so no one source is hit hard.
const queue = records.filter((r) => r.access?.url);
await Promise.all(
  Array.from({ length: 5 }, async () => {
    for (let rec = queue.shift(); rec; rec = queue.shift()) results[rec.id] = await check(rec);
  })
);
const all = Object.values(results);
const report = {
  checkedAt: started.toISOString(),
  about: "A daily check of every record in the Ghana Commons Data collection: whether its download link answers, and, where the source has an API, when the source last changed and the address to query it live.",
  counts: { records: all.length, working: all.filter((r) => r.ok).length, withSourceDate: all.filter((r) => r.updated).length },
  records: results,
};
const body = JSON.stringify(report, null, 1);
if (process.argv.includes("--dry-run")) console.log(body);
else await put("status/data.json", body);
console.log(`Checked ${report.counts.records} records: ${report.counts.working} links answer, ${report.counts.withSourceDate} with a date from the source.`);
for (const [id, r] of Object.entries(results)) if (!r.ok) console.log(`  ${id}: ${r.status || r.error} ${r.url}`);
