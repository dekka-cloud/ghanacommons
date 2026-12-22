// Serves the library's photographs from its private Dekka bucket. The bucket's address and keys come from the
// service's variables, which reference the bucket, so no key is written anywhere. Only GET and HEAD under /img/, and
// the daily report at /status/data.json, are answered; everything else is a 404. Each request is signed with AWS Signature Version 4 and streamed through.
import { createServer } from "node:http";
import { createHash, createHmac } from "node:crypto";
import { Agent as HttpsAgent, request as httpsRequest } from "node:https";
import { Agent as HttpAgent, request as httpRequest } from "node:http";

const env = (k) => process.env[k] ?? "";
const ENDPOINT = new URL(env("S3_ENDPOINT") || env("AWS_ENDPOINT_URL_S3"));
const BUCKET = env("S3_BUCKET");
const REGION = env("S3_REGION") || env("AWS_REGION") || "auto";
const KEY_ID = env("S3_ACCESS_KEY_ID") || env("AWS_ACCESS_KEY_ID");
const SECRET = env("S3_SECRET_ACCESS_KEY") || env("AWS_SECRET_ACCESS_KEY");
const PATH_STYLE = env("S3_FORCE_PATH_STYLE") !== "false";
const PORT = Number(env("PORT") || 3000);
// Connections to the bucket are kept open between requests, so each photo skips a new TLS handshake.
const AGENT = ENDPOINT.protocol === "http:" ? new HttpAgent({ keepAlive: true, maxSockets: 64 }) : new HttpsAgent({ keepAlive: true, maxSockets: 64 });

const sha256 = (s) => createHash("sha256").update(s).digest("hex");
const hmac = (k, s) => createHmac("sha256", k).update(s).digest();
// S3 wants every byte outside the unreserved set encoded, slashes kept.
const encode = (p) => p.split("/").map((seg) => encodeURIComponent(seg).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase())).join("/");

function signed(method, key) {
  const host = PATH_STYLE ? ENDPOINT.host : `${BUCKET}.${ENDPOINT.host}`;
  const path = PATH_STYLE ? `/${BUCKET}/${encode(key)}` : `/${encode(key)}`;
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const day = amzDate.slice(0, 8);
  const payload = "UNSIGNED-PAYLOAD";
  const headers = { host, "x-amz-content-sha256": payload, "x-amz-date": amzDate };
  const names = Object.keys(headers).sort();
  const canonical = [method, path, "", ...names.map((n) => `${n}:${headers[n]}`), "", names.join(";"), payload].join("\n");
  const scope = `${day}/${REGION}/s3/aws4_request`;
  const toSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256(canonical)].join("\n");
  const kDate = hmac(`AWS4${SECRET}`, day);
  const kSigning = hmac(hmac(hmac(kDate, REGION), "s3"), "aws4_request");
  const signature = createHmac("sha256", kSigning).update(toSign).digest("hex");
  headers.authorization = `AWS4-HMAC-SHA256 Credential=${KEY_ID}/${scope}, SignedHeaders=${names.join(";")}, Signature=${signature}`;
  return { host, path, headers };
}

const PASS = ["content-type", "content-length", "etag", "last-modified"];

createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://local");
  if (url.pathname === "/healthz") return void res.writeHead(200, { "content-type": "text/plain" }).end("ok");
  const method = req.method === "HEAD" ? "HEAD" : req.method === "GET" ? "GET" : null;
  let key;
  try {
    key = decodeURIComponent(url.pathname.slice(1));
  } catch {
    key = "";
  }
  const report = key === "status/data.json";
  if (!method || !(key.startsWith("img/") || report) || key.includes("..")) return void res.writeHead(404, { "content-type": "text/plain" }).end("Not found");
  const s = signed(method, key);
  const send = ENDPOINT.protocol === "http:" ? httpRequest : httpsRequest;
  const up = send({ host: s.host, port: ENDPOINT.port || undefined, path: s.path, method, headers: s.headers, timeout: 20000, agent: AGENT }, (r) => {
    const ok = r.statusCode === 200;
    const out = { "access-control-allow-origin": "*", "x-content-type-options": "nosniff" };
    for (const h of PASS) if (r.headers[h]) out[h] = r.headers[h];
    out["cache-control"] = !ok ? "no-store" : report ? "public, max-age=600" : "public, max-age=604800, stale-while-revalidate=86400";
    if (req.headers["if-none-match"] && r.headers.etag && req.headers["if-none-match"] === r.headers.etag) {
      r.resume();
      return void res.writeHead(304, out).end();
    }
    res.writeHead(ok ? 200 : r.statusCode === 403 || r.statusCode === 404 ? 404 : 502, out);
    if (ok) r.pipe(res);
    else {
      r.resume();
      res.end();
    }
  });
  up.on("timeout", () => up.destroy(new Error("timeout")));
  up.on("error", () => {
    if (!res.headersSent) res.writeHead(502, { "content-type": "text/plain" });
    res.end();
  });
  up.end();
}).listen(PORT, () => console.log(`media-proxy on ${PORT}, bucket ${BUCKET}`));
