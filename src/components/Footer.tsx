"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import { ART, INK, LINES, PAPER } from "@/lib/art";
import { GROUPS } from "@/components/Nav";

type Item = { key: string; title: string };

/** A collection's line drawing, inked in the page's colours so it reads in both themes, with its strokes drawn on. */
function markup(key: string): string {
  const draw = ART[key];
  if (!draw) return "";
  return draw("var(--accent)")
    .replaceAll(INK, "currentColor")
    .replaceAll(PAPER, "var(--bg)")
    .replace(/<(path|circle|rect|ellipse)(?![^>]*stroke-dasharray)/g, '<$1 pathLength="1" class="stroke"');
}

/**
 * The foot of every page: every collection as one run of names under the four headings the menu uses, and beside it
 * the drawing of whichever collection the reader points at. It starts on the collection of the page it sits on.
 */
export function Footer({ collections, repo }: { collections: Item[]; repo: string }) {
  const pathname = usePathname();
  const first = pathname.split("/")[1];
  const home = collections.some((c) => c.key === first) ? first : "crafts";
  const [shown, setShown] = useState(home);
  const key = collections.some((c) => c.key === shown) ? shown : home;
  const title = collections.find((c) => c.key === key)?.title ?? "";

  const groups = useMemo(() => {
    const grouped = new Set(GROUPS.flatMap((g) => g.keys));
    const rest = collections.filter((c) => !grouped.has(c.key)).map((c) => c.key);
    return GROUPS.map((g, i) => ({
      title: g.title,
      items: (i === GROUPS.length - 1 ? [...g.keys, ...rest] : g.keys).flatMap((k) => collections.filter((c) => c.key === k)),
    }));
  }, [collections]);

  return (
    <footer className="wrap">
      <div className="foot">
        <figure className="foot-art" data-c={key} aria-live="polite">
          <svg key={key} viewBox="0 0 240 240" aria-hidden="true">
            <g fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: markup(key) }} />
          </svg>
          <figcaption>
            <span className="foot-title">{title}</span>
            <span className="t-mute">{LINES[key]}</span>
          </figcaption>
        </figure>

        <nav className="foot-index" aria-label="Collections" onPointerLeave={() => setShown(home)}>
          {groups.map((g) => (
            <p key={g.title}>
              <span className="foot-head">{g.title}</span>{" "}
              {g.items.map((c) => (
                <span key={c.key}>
                  <Link href={`/${c.key}`} data-c={c.key} aria-current={c.key === first ? "page" : undefined} onPointerEnter={() => setShown(c.key)} onFocus={() => setShown(c.key)}>
                    {c.title}
                  </Link>{" "}
                </span>
              ))}
            </p>
          ))}
        </nav>

        <div className="foot-base t-small">
          <p>
            An open library of Ghanaian culture, free to read and to reuse. Curated by{" "}
            <a className="link" href="https://dekka.cloud" rel="noreferrer">
              Dekka
            </a>
            .
          </p>
          <p className="t-mute">Text and data are CC BY-SA 4.0. Museum photographs are in the public domain or CC BY 4.0, and every picture carries its own credit.</p>
          <ul>
            <li>
              <Link href="/faq">Questions and answers</Link>
            </li>
            <li>
              <Link href="/developers">For developers</Link>
            </li>
            <li>
              <a href={repo} rel="noreferrer">
                <span className="ext">GitHub</span>
              </a>
            </li>
            <li>
              <Link href="/terms">Terms</Link>
            </li>
            <li>
              <Link href="/privacy">Privacy</Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
