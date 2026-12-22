"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { LINES } from "@/lib/art";
import { SCENES } from "@/lib/footer-art";
import { GROUPS } from "@/components/Nav";

type Item = { key: string; title: string };

/** A scene's two layers: the colour laid down a little out of register, then the pen line drawn on over it. */
function Scene({ k }: { k: string }) {
  const scene = SCENES[k]?.();
  if (!scene) return null;
  const line = scene.ink.replace(/<(path|circle|rect|ellipse)(?![^>]*fill="currentColor")/g, '<$1 pathLength="1" class="stroke"');
  return (
    <svg key={k} viewBox="0 0 240 240" aria-hidden="true">
      <defs>
        <filter id="foot-pen">
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="4" />
          <feDisplacementMap in="SourceGraphic" scale="2.6" />
        </filter>
        <filter id="foot-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="1" seed="2" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.9 1.25" result="a" />
          <feComposite in="SourceGraphic" in2="a" operator="in" />
        </filter>
      </defs>
      <g className="tint" filter="url(#foot-grain)" dangerouslySetInnerHTML={{ __html: scene.tint }} />
      <g className="ink" filter="url(#foot-pen)" dangerouslySetInnerHTML={{ __html: line }} />
    </svg>
  );
}

/**
 * The foot of every page: every collection as one run of names under the four headings the menu uses, and beside it
 * a drawing of the collection that is lit. The light starts on the page's own collection and moves through the rest.
 */
export function Footer({ collections, repo }: { collections: Item[]; repo: string }) {
  const pathname = usePathname();
  const first = pathname.split("/")[1];
  const home = collections.some((c) => c.key === first) ? first : "crafts";
  const [shown, setShown] = useState(home);
  const [held, setHeld] = useState(false);
  const foot = useRef<HTMLDivElement>(null);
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
  const order = useMemo(() => groups.flatMap((g) => g.items.map((c) => c.key)), [groups]);

  // One collection is always lit, and the light moves on every few seconds while the footer is on screen. Pointing at
  // the footer or tabbing into it holds it still, and it never moves for someone who has asked for less motion.
  useEffect(() => {
    const el = foot.current;
    if (!el || held || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: ReturnType<typeof setInterval> | null = null;
    const io = new IntersectionObserver(([e]) => {
      if (timer) clearInterval(timer);
      timer = e.isIntersecting ? setInterval(() => setShown((k) => order[(order.indexOf(k) + 1) % order.length]), 3600) : null;
    });
    io.observe(el);
    return () => {
      io.disconnect();
      if (timer) clearInterval(timer);
    };
  }, [held, order]);

  return (
    <footer className="wrap">
      <div className="foot" ref={foot} onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHeld(false)}>
        <figure className="foot-art" data-c={key}>
          <Scene k={key} />
          <figcaption>
            <span className="foot-title">{title}</span>
            <span className="t-mute">{LINES[key]}</span>
          </figcaption>
        </figure>

        <nav className="foot-index" aria-label="Collections">
          {groups.map((g) => (
            <p key={g.title}>
              <span className="foot-head">{g.title}</span>{" "}
              {g.items.map((c) => (
                <span key={c.key}>
                  <Link href={`/${c.key}`} data-c={c.key} aria-current={c.key === first ? "page" : undefined} data-on={c.key === key ? "" : undefined} onPointerEnter={() => setShown(c.key)} onFocus={() => setShown(c.key)}>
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
