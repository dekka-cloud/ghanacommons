"use client";

import Link from "next/link";
import { useState } from "react";

export interface CustomView {
  id: string;
  name: string;
  href: string;
  stage: string;
  people: string;
  first: string;
  words: string[];
}

/**
 * A life drawn as one line, from birth to the ancestors, with the customs of every people at each stop on it.
 * Choosing a stop lays the peoples' ways of keeping that moment side by side.
 */
export function LifeLine({ stages, customs }: { stages: string[]; customs: CustomView[] }) {
  const [on, setOn] = useState(stages[0]);
  const at = stages.indexOf(on);
  const shown = customs.filter((c) => c.stage === on);
  return (
    <div className="life">
      <div className="life-line" role="group" aria-label="Stage of life">
        <div className="life-stops">
        {/* The line runs from the first stop to the last, and fills as far as the stop that is chosen. */}
        <span className="life-track" aria-hidden="true" style={{ width: `calc((100% - 4px) * ${(stages.length - 1) / stages.length})` }}>
          <span style={{ width: `${(at / Math.max(1, stages.length - 1)) * 100}%` }} />
        </span>
        {stages.map((s, i) => (
          <button key={s} type="button" className="life-stop" aria-pressed={s === on} data-past={i < at || undefined} onClick={(e) => {
              setOn(s);
              e.currentTarget.scrollIntoView({ inline: "center", block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
            }}>
            <i aria-hidden="true" />
            <span>{s}</span>
          </button>
        ))}
        </div>
      </div>
      <div className="life-grid swap" key={on}>
        {shown.map((c) => (
          <Link key={c.id} href={c.href} className="life-card">
            <span className="t-small t-mute">{c.people}</span>
            <b>{c.name}</b>
            <span className="life-first">{c.first}</span>
            {c.words.length ? <span className="life-words">{c.words.join(" · ")}</span> : null}
          </Link>
        ))}
      </div>
    </div>
  );
}
