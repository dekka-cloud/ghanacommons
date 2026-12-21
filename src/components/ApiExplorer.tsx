"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type Endpoint = { key: string; title: string; path: string; count?: number; kb: number };

type Result = { state: "idle" } | { state: "loading" } | { state: "done"; status: number; ms: number; body: string } | { state: "failed" };

const LANGS = [
  { key: "curl", name: "curl" },
  { key: "js", name: "JavaScript" },
  { key: "py", name: "Python" },
] as const;
type Lang = (typeof LANGS)[number]["key"];

function snippet(lang: Lang, url: string, bundle: boolean) {
  if (lang === "curl") return `curl ${url}`;
  if (lang === "js") return bundle ? `const res = await fetch("${url}");\nconst { collections } = await res.json();` : `const res = await fetch("${url}");\nconst { count, data } = await res.json();`;
  return bundle ? `import requests\n\ncollections = requests.get("${url}").json()["collections"]` : `import requests\n\ndata = requests.get("${url}").json()["data"]`;
}

/** The response with its list cut to the first record, so the shape is readable without the whole file on the page. */
function preview(json: Record<string, unknown>) {
  if (Array.isArray(json.data)) {
    const rest = json.data.length - 1;
    const text = JSON.stringify({ ...json, data: json.data.slice(0, 1) }, null, 2);
    return rest > 0 ? text.replace(/\n {2}\]\n\}$/, `,\n    // and ${rest} more\n  ]\n}`) : text;
  }
  if (json.collections && typeof json.collections === "object") {
    const lists = json.collections as Record<string, unknown[]>;
    const text = JSON.stringify({ ...json, collections: Object.fromEntries(Object.keys(lists).map((k) => [k, `@@${lists[k].length}`])) }, null, 2);
    return text.replace(/"@@(\d+)"/g, "[ /* $1 records */ ]");
  }
  return JSON.stringify(json, null, 2);
}

/** Pick a file, see how to ask for it, and see what comes back. The request is real: it goes to the same address anyone else would call. */
export function ApiExplorer({ base, endpoints }: { base: string; endpoints: Endpoint[] }) {
  const [on, setOn] = useState(endpoints.findIndex((e) => e.key === "festivals") >= 0 ? endpoints.findIndex((e) => e.key === "festivals") : 0);
  const [lang, setLang] = useState<Lang>("curl");
  const [result, setResult] = useState<Result>({ state: "idle" });
  const [copied, setCopied] = useState(false);
  const turn = useRef(0);
  const endpoint = endpoints[on];
  const url = `${base}${endpoint.path}`;
  const heavy = endpoint.kb > 400;
  const code = snippet(lang, url, endpoint.key === "all");

  const run = useCallback(async (path: string) => {
    const mine = ++turn.current;
    setResult({ state: "loading" });
    try {
      const started = performance.now();
      const res = await fetch(path);
      const json = (await res.json()) as Record<string, unknown>;
      if (mine === turn.current) setResult({ state: "done", status: res.status, ms: Math.round(performance.now() - started), body: preview(json) });
    } catch {
      if (mine === turn.current) setResult({ state: "failed" });
    }
  }, []);

  useEffect(() => {
    if (heavy) {
      turn.current++;
      setResult({ state: "idle" });
    } else run(endpoint.path);
  }, [endpoint.path, heavy, run]);

  const size = endpoint.kb >= 1000 ? `${(endpoint.kb / 1024).toFixed(1)} MB` : `${endpoint.kb} KB`;
  return (
    <div className="api">
      <div className="api-pick" role="group" aria-label="File">
        {endpoints.map((e, i) => (
          <button key={e.key} type="button" className="chip" aria-pressed={i === on} onClick={() => setOn(i)}>
            {e.title}
          </button>
        ))}
      </div>
      <div className="api-box">
        <div className="api-line">
          <span className="api-verb">GET</span>
          <code>{url}</code>
          <span className="api-meta">
            {endpoint.count !== undefined ? `${endpoint.count} records, ` : ""}
            {size}
          </span>
        </div>
        <div className="api-ask">
          <div className="api-langs" role="group" aria-label="Language">
            {LANGS.map((l) => (
              <button key={l.key} type="button" aria-pressed={l.key === lang} onClick={() => setLang(l.key)}>
                {l.name}
              </button>
            ))}
            <button
              type="button"
              className="api-copy"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(code);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1600);
                } catch {}
              }}
            >
              <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>
          <pre tabIndex={0} aria-label="Request">
            <code>{code}</code>
          </pre>
        </div>
        <div className="api-answer">
          <div className="api-status" aria-live="polite">
            {result.state === "done" ? (
              <>
                <span className="api-ok" data-ok={result.status === 200}>
                  {result.status}
                </span>
                <span>{result.ms} ms from your browser</span>
              </>
            ) : result.state === "loading" ? (
              <span>Asking</span>
            ) : result.state === "failed" ? (
              <span>The request did not go through. Try again.</span>
            ) : (
              <span>This file is {size}, so it is fetched only when you ask.</span>
            )}
            <button type="button" className="api-run" onClick={() => run(endpoint.path)}>
              {result.state === "done" || result.state === "failed" ? "Run again" : "Run"}
            </button>
          </div>
          <pre tabIndex={0} aria-label="Response" data-empty={result.state !== "done"}>
            <code>{result.state === "done" ? result.body : ""}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
