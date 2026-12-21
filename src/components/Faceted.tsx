"use client";

import { useMemo, useState } from "react";

/**
 * A long list behind one or two rows of choices. It shows a page of rows at a time and a button for the next page,
 * so a collection of several hundred records never unrolls down the whole screen.
 */
export function Faceted({
  items,
  facets,
  page = 12,
  noun,
  className = "rows",
  initial,
}: {
  /** `tags[i]` is the item's value under `facets[i]`. */
  items: Array<{ id: string; tags: string[]; node: React.ReactNode }>;
  facets: Array<{ label: string; values: string[] }>;
  page?: number;
  noun: string;
  className?: string;
  /** The choice each row starts on, when the page should open on one part of the list. */
  initial?: string[];
}) {
  const [picked, setPicked] = useState<string[]>(() => facets.map((_, i) => initial?.[i] ?? ""));
  const [pages, setPages] = useState(1);
  const shown = useMemo(() => items.filter((it) => picked.every((p, i) => !p || it.tags[i] === p)), [items, picked]);
  const pick = (i: number, value: string) => {
    setPicked((old) => old.map((p, j) => (j === i ? value : p)));
    setPages(1);
  };
  /** How many rows a choice would leave, given the other row's choice, so an empty choice can be dimmed. */
  const left = (i: number, value: string) => items.filter((it) => it.tags[i] === value && picked.every((p, j) => j === i || !p || it.tags[j] === p)).length;
  const visible = shown.slice(0, pages * page);
  const rest = shown.length - visible.length;
  return (
    <>
      <div className="facets">
        {facets.map((f, i) => (
          <div className={i === 0 ? "picks" : "picks minor"} role="group" aria-label={f.label} key={f.label}>
            <button type="button" className="pick" aria-pressed={picked[i] === ""} onClick={() => pick(i, "")}>
              All
            </button>
            {f.values.map((v) => (
              <button key={v} type="button" className="pick" aria-pressed={picked[i] === v} disabled={picked[i] !== v && left(i, v) === 0} onClick={() => pick(i, v)}>
                {v}
              </button>
            ))}
          </div>
        ))}
      </div>
      <p className="facet-count t-small t-mute" aria-live="polite">
        {shown.length.toLocaleString("en-GB")} {shown.length === 1 ? noun.replace(/s$/, "") : noun}
      </p>
      <div className={`${className} swap`} key={picked.join("|")}>
        {visible.map((it) => (
          <div key={it.id} style={{ display: "contents" }}>
            {it.node}
          </div>
        ))}
      </div>
      {rest > 0 ? (
        <button type="button" className="more-btn" onClick={() => setPages((n) => n + 1)}>
          Show {Math.min(page, rest)} more
        </button>
      ) : null}
    </>
  );
}
