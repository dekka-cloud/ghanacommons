"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { GHANA_MARK } from "@/lib/mark";

export interface SearchItem {
  title: string;
  sub: string;
  href: string;
  /** Lower-case text the query is matched against. */
  hay: string;
}
export interface MenuItem {
  key: string;
  title: string;
  blurb: string;
}

function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  return (
    <button
      type="button"
      className="theme"
      aria-pressed={dark}
      aria-label="Dark theme"
      onClick={() => {
        const root = document.documentElement;
        const next = !root.classList.contains("dark");
        root.classList.add("theme-switching");
        root.classList.toggle("dark", next);
        try {
          localStorage.setItem("gc-theme", next ? "dark" : "light");
        } catch {}
        document.querySelector('meta[name="theme-color"]')?.setAttribute("content", next ? "#0b0b0c" : "#ffffff");
        setDark(next);
        requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("theme-switching")));
      }}
    >
      <svg viewBox="0 0 18 18" aria-hidden="true">
        <circle cx="9" cy="9" r="8" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M9 1a8 8 0 0 1 0 16z" fill="currentColor" />
      </svg>
    </button>
  );
}

function Search({ menu }: { menu: MenuItem[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const [items, setItems] = useState<SearchItem[]>([]);
  const asked = useRef(false);
  // The index is one file, fetched the first time the search opens so that pages do not carry it.
  const load = () => {
    if (asked.current) return;
    asked.current = true;
    fetch("/search.json")
      .then((r) => r.json())
      .then(setItems)
      .catch(() => (asked.current = false));
  };
  const show = () => {
    load();
    if (!ref.current?.open) ref.current?.showModal();
  };

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return menu.map((m) => ({ title: m.title, sub: "", href: `/${m.key}`, hay: "" }));
    const starts = items.filter((i) => i.title.toLowerCase().startsWith(q));
    const rest = items.filter((i) => !starts.includes(i) && i.hay.includes(q));
    return [...starts, ...rest].slice(0, 9);
  }, [query, items, menu]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
      if ((e.key === "/" && !typing) || (e.key === "k" && (e.metaKey || e.ctrlKey))) {
        e.preventDefault();
        show();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (href: string) => {
    ref.current?.close();
    router.push(href);
  };

  return (
    <>
      <button type="button" className="search" onClick={show} onPointerEnter={load} onFocus={load} aria-haspopup="dialog">
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="8.5" cy="8.5" r="5.5" />
          <path d="m12.8 12.8 4.4 4.4" />
        </svg>
        <span>Search</span>
        <kbd aria-hidden="true">/</kbd>
      </button>
      <dialog
        ref={ref}
        className="search-dialog"
        aria-label="Search the archive"
        onClose={() => {
          setQuery("");
          setCursor(0);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) ref.current?.close();
        }}
      >
        <input
          type="search"
          value={query}
          placeholder="Search a town, a dish, a name"
          aria-label="Search the archive"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="go"
          onChange={(e) => {
            setQuery(e.target.value);
            setCursor(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setCursor((c) => Math.min(c + 1, results.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setCursor((c) => Math.max(c - 1, 0));
            } else if (e.key === "Enter" && results[cursor]) {
              e.preventDefault();
              go(results[cursor].href);
            }
          }}
        />
        {results.length ? (
          <ul>
            {results.map((r, i) => (
              <li key={r.href}>
                <a
                  href={r.href}
                  aria-selected={i === cursor}
                  onPointerMove={() => setCursor(i)}
                  onClick={(e) => {
                    e.preventDefault();
                    go(r.href);
                  }}
                >
                  <span>{r.title}</span>
                  <span>{r.sub}</span>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">Nothing in the archive matches “{query.trim()}”. Try a town, a people or a dish.</p>
        )}
      </dialog>
    </>
  );
}

/** The collections menu in four groups, so every name fits on one screen. A collection missing here joins the last group. */
export const GROUPS: Array<{ title: string; keys: string[] }> = [
  { title: "Land and people", keys: ["regions", "peoples", "languages", "kingdoms", "places", "place-names", "neighbourhoods", "architecture", "markets", "transport", "nature"] },
  { title: "Life and belief", keys: ["history", "lives", "diaspora", "faith", "customs", "festivals", "names", "food", "games", "sport", "schools"] },
  { title: "Sound and making", keys: ["rhythms", "music", "scenes", "dance", "film", "art", "fashion", "cloth", "crafts", "objects"] },
  { title: "Words and archives", keys: ["proverbs", "words", "stories", "symbols", "reading", "press", "recordings", "archives", "money", "data"] },
];

export function Nav({ menu }: { menu: MenuItem[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [tip, setTip] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const here = menu.find((m) => pathname === `/${m.key}` || pathname.startsWith(`/${m.key}/`));
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  const hold = () => {
    if (timer.current) clearTimeout(timer.current);
  };
  // The shelf opens when a mouse reaches the word and closes a moment after the mouse leaves the bar, so a diagonal move toward a name does not shut it. Touch and keyboard open it with a press.
  const enter = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    hold();
    setOpen(true);
  };
  const leave = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    hold();
    timer.current = setTimeout(() => setOpen(false), 180);
  };
  return (
    <header
      className={`bar${open ? " open" : ""}`}
      data-c={here?.key}
      onPointerLeave={leave}
      onPointerEnter={(e) => e.pointerType === "mouse" && hold()}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <div className="wrap nav">
        <Link href="/" className="wm" aria-label="Ghana Commons, home">
          <svg viewBox="-20 -20 727 1040" aria-hidden="true">
            <path d={GHANA_MARK} />
          </svg>
          <span>
            <b>Ghana</b> Commons
          </span>
        </Link>
        <nav aria-label="Main">
          <button type="button" className="trigger" aria-expanded={open} aria-controls="collections-menu" onPointerEnter={enter} onClick={() => setOpen((o) => !o)}>
            <span>Collections</span>
            {here ? <i>{here.title}</i> : null}
            <svg viewBox="0 0 10 10" aria-hidden="true">
              <path d="M1.5 3.5 5 7l3.5-3.5" />
            </svg>
          </button>
        </nav>
        <div className="tools">
          <Search menu={menu} />
          <ThemeToggle />
        </div>
      </div>
      <div id="collections-menu" className="shelf" inert={!open}>
        <div>
          <div className="wrap shelf-in">
            {GROUPS.map((g, gi) => {
              const grouped = new Set(GROUPS.flatMap((x) => x.keys));
              const keys = gi === GROUPS.length - 1 ? [...g.keys, ...menu.map((m) => m.key).filter((k) => !grouped.has(k))] : g.keys;
              const items = keys.flatMap((k) => menu.filter((m) => m.key === k));
              return items.length ? (
                <div key={g.title} className="shelf-group">
                  <p className="shelf-head">{g.title}</p>
                  <ul>
                    {items.map((m, i) => (
                      <li key={m.key}>
                        <Link
                          href={`/${m.key}`}
                          data-c={m.key}
                          aria-current={here?.key === m.key ? "page" : undefined}
                          aria-describedby="shelf-tip"
                          style={{ "--i": gi * 2 + i } as React.CSSProperties}
                          onPointerEnter={() => setTip(m.key)}
                          onFocus={() => setTip(m.key)}
                          onClick={() => setOpen(false)}
                        >
                          {m.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null;
            })}
          </div>
          <div className="wrap">
            <p id="shelf-tip" className="shelf-tip">
            {(menu.find((m) => m.key === tip) ?? here)?.blurb ?? "Choose a collection, or press / to search the whole library."}
          </p>
          </div>
        </div>
      </div>
    </header>
  );
}
