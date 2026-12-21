"use client";

import Link from "next/link";
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

export interface ReaderBook {
  id: string;
  title: string;
  author: string;
  year: string;
  href: string;
  identifier: string;
  lang: string;
  /** The colour of the book's cloth, which its boards take. */
  hue: number;
  edition?: string;
  chars: number;
  parts: Array<{ file: string; title: string | null; chars: number; firstLeaf: number }>;
}

/** A paragraph of the book. `b` lists the scanned pages that begin inside it: where in the text, which leaf of the scan, and the number printed on that page. */
interface Para {
  t: string;
  /** 1 on a heading. On a figure it is the height of the scanned leaf. */
  h?: number;
  b?: Array<[number, number, string | null]>;
  /** A plate, map or figure: the leaf of the scan it is on, the size of that leaf, and its caption. `part` marks a page of text with a picture set in it. */
  f?: number;
  w?: number;
  c?: string;
  part?: boolean;
}

interface Highlight {
  id: string;
  part: number;
  para: number;
  start: number;
  end: number;
  text: string;
}

interface Place {
  part: number;
  para: number;
}

/** What a reader leaves behind in a book. It is kept in this browser and nowhere else. */
interface Kept {
  last?: Place;
  ribbon?: Place | null;
  marks: Highlight[];
  size: number;
}

const SIZES = [16, 18, 20.5];
const EMPTY: Kept = { marks: [], size: 1 };

function useKept(id: string) {
  const key = `ghana-commons:book:${id}`;
  const [kept, setKept] = useState<Kept>(EMPTY);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) setKept({ ...EMPTY, ...(JSON.parse(raw) as Kept) });
    } catch {
      // A browser that refuses storage still gets a working reader, with nothing remembered.
    }
    setReady(true);
  }, [key]);
  const keep = useCallback(
    (change: (now: Kept) => Kept) =>
      setKept((now) => {
        const next = change(now);
        try {
          window.localStorage.setItem(key, JSON.stringify(next));
        } catch {
          // Nothing to do: the change still holds for this visit.
        }
        return next;
      }),
    [key],
  );
  return { kept, keep, ready };
}

const Paragraph = memo(function Paragraph({ index, para, marks, scan }: { index: number; para: Para; marks: Highlight[]; scan: string }) {
  if (para.f !== undefined) {
    const ratio = para.w && para.h ? para.w / para.h : 0.66;
    return (
      <figure data-p={index} className={`rd-fig${ratio > 1.15 ? " wide" : ""}`} style={{ "--ratio": ratio } as React.CSSProperties}>
        <a href={scanUrl(scan, para.f)} target="_blank" rel="noreferrer" aria-label="Open this page of the scan at the Internet Archive">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`https://archive.org/download/${scan}/page/n${para.f}_w900.jpg`} alt={para.part ? "A page of the book with a picture set in the text" : "A plate from the book, shown from the scan"} loading="lazy" decoding="async" />
        </a>
        <figcaption>{para.part ? "A page with a picture in it" : "Plate"}, scan page {para.f + 1}</figcaption>
      </figure>
    );
  }
  const cuts = new Set<number>([0, para.t.length]);
  for (const m of marks) {
    cuts.add(Math.min(m.start, para.t.length));
    cuts.add(Math.min(m.end, para.t.length));
  }
  for (const [at] of para.b ?? []) cuts.add(Math.min(at, para.t.length));
  const order = Array.from(cuts).sort((a, b) => a - b);
  const nodes: React.ReactNode[] = [];
  order.forEach((from, k) => {
    for (const [at, leaf, printed] of para.b ?? []) {
      if (Math.min(at, para.t.length) === from) nodes.push(<i key={`b${leaf}`} className="pb" data-leaf={leaf} data-n={printed ?? ""} />);
    }
    const to = order[k + 1];
    if (to === undefined) return;
    const text = para.t.slice(from, to);
    const mark = marks.find((m) => m.start <= from && m.end >= to);
    nodes.push(
      mark ? (
        <mark key={from} data-mark={mark.id}>
          {text}
        </mark>
      ) : (
        text
      ),
    );
  });
  if (para.h)
    return (
      <h2 data-p={index} className="rd-h">
        {nodes}
      </h2>
    );
  // A short line set in capitals is a line of a title page or a caption, and is set as one.
  const letters = para.t.replace(/[^A-Za-z]/g, "");
  const caps = para.t.length < 90 && letters.length > 3 && letters.replace(/[^A-Z]/g, "").length / letters.length > 0.7;
  return (
    <p data-p={index} className={caps ? "caps" : undefined}>
      {nodes}
    </p>
  );
});

/** Characters from the start of a paragraph to a point inside it. Page markers hold no text, so they do not count. */
function offsetIn(p: Element, node: Node, offset: number): number {
  const r = document.createRange();
  r.selectNodeContents(p);
  r.setEnd(node, offset);
  return r.toString().length;
}

const scanUrl = (identifier: string, leaf: number) => `https://archive.org/details/${identifier}/page/n${leaf}/mode/1up`;

export function Reader({ book }: { book: ReaderBook }) {
  const { kept, keep, ready } = useKept(book.id);
  const [part, setPart] = useState(0);
  const [paras, setParas] = useState<Para[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [spread, setSpread] = useState(0);
  const [spreads, setSpreads] = useState(1);
  const [two, setTwo] = useState(true);
  const [drawer, setDrawer] = useState<"" | "contents" | "marks">("");
  const [tool, setTool] = useState<{ x: number; y: number; remove?: string } | null>(null);
  const [leaves, setLeaves] = useState<Array<{ leaf: number; printed: string }>>([]);
  const [fading, setFading] = useState(false);

  const bookRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const flowRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<HTMLDivElement>(null);
  const cache = useRef(new Map<number, Para[]>());
  const geo = useRef({ shift: 1, col: 1, gap: 0, per: 2 });
  /** Where to land once the next part or the next layout is ready. */
  const aim = useRef<{ para?: number; end?: boolean; share?: number } | null>(null);
  const busy = useRef(false);
  const queued = useRef<0 | 1 | -1>(0);
  const turnRef = useRef<(dir: 1 | -1, quick?: boolean) => void>(() => {});
  const opened = useRef(false);

  const size = SIZES[kept.size] ?? SIZES[1];
  const before = useMemo(() => book.parts.map((_, i) => book.parts.slice(0, i).reduce((sum, p) => sum + p.chars, 0)), [book.parts]);
  const done = Math.min(1, (before[part] + book.parts[part].chars * (spreads > 1 ? spread / spreads : 0)) / Math.max(1, book.chars));
  const chapters = useMemo(() => book.parts.map((p, i) => ({ ...p, i })).filter((p) => p.title), [book.parts]);
  const chapter = [...chapters].reverse().find((c) => c.i <= part)?.title ?? "";

  const load = useCallback(
    async (i: number): Promise<Para[] | null> => {
      const have = cache.current.get(i);
      if (have) return have;
      try {
        const res = await fetch(`/books/${book.id}/${book.parts[i].file}`);
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { paras: Para[] };
        const list = data.paras.map((x) => (x.t === undefined ? { ...x, t: "" } : x));
        cache.current.set(i, list);
        return list;
      } catch {
        return null;
      }
    },
    [book.id, book.parts],
  );

  const open = useCallback(
    async (i: number, land: { para?: number; end?: boolean; share?: number } = {}) => {
      if (i < 0 || i >= book.parts.length) return;
      setFading(true);
      const data = await load(i);
      if (!data) {
        setFailed(true);
        setFading(false);
        return;
      }
      aim.current = land;
      setFailed(false);
      setPart(i);
      setParas(data);
      setTool(null);
    },
    [book.parts.length, load],
  );

  // Open where the reader left off, once the browser's note has been read.
  useEffect(() => {
    if (!ready || opened.current) return;
    opened.current = true;
    const last = kept.last && kept.last.part < book.parts.length ? kept.last : { part: 0, para: 0 };
    void open(last.part, { para: last.para });
  }, [ready, kept.last, book.parts.length, open]);

  // The reader takes the whole window, so the page behind it must not scroll.
  useEffect(() => {
    document.documentElement.classList.add("reading");
    return () => document.documentElement.classList.remove("reading");
  }, []);

  /** Measure the pages, count the spreads, and settle on the one that was asked for. */
  const settle = useCallback(() => {
    const sheet = sheetRef.current;
    const flow = flowRef.current;
    const bookEl = bookRef.current;
    if (!sheet || !flow || !bookEl) return;
    const wide = bookEl.clientWidth >= 860;
    const style = getComputedStyle(sheet);
    const inner = sheet.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const gap = wide ? parseFloat(style.paddingLeft) * 2 : parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
    const col = wide ? (inner - gap) / 2 : inner;
    const per = wide ? 2 : 1;
    bookEl.style.setProperty("--rd-h", `${flow.clientHeight}px`);
    flow.style.columnWidth = `${col}px`;
    flow.style.columnGap = `${gap}px`;
    const shift = per * (col + gap);
    geo.current = { shift, col, gap, per };
    const cols = Math.max(1, Math.round((flow.scrollWidth + gap) / (col + gap)));
    const count = Math.max(1, Math.ceil(cols / per));
    let target: number | null = null;
    const land = aim.current;
    if (land) {
      if (land.end) target = count - 1;
      else if (land.share !== undefined) target = Math.min(count - 1, Math.floor(land.share * count));
      else if (land.para !== undefined) {
        const el = flow.querySelector<HTMLElement>(`[data-p="${land.para}"]`);
        target = el ? Math.floor(Math.round((el.getBoundingClientRect().left - flow.getBoundingClientRect().left) / (col + gap)) / per) : 0;
      }
      aim.current = null;
    }
    setTwo(wide);
    setSpreads(count);
    setSpread((now) => Math.max(0, Math.min(count - 1, target ?? now)));
    setFading(false);
  }, []);

  useLayoutEffect(() => {
    if (paras) settle();
  }, [paras, size, settle]);

  // A resized window keeps the reader on the paragraph it was showing.
  useEffect(() => {
    const bookEl = bookRef.current;
    if (!bookEl) return;
    let first = true;
    const watch = new ResizeObserver(() => {
      if (first) {
        first = false;
        return;
      }
      const para = firstShown();
      if (para !== null) aim.current = { para };
      settle();
    });
    watch.observe(bookEl);
    return () => watch.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settle]);

  /** The first paragraph that starts on the pages now open. */
  const firstShown = useCallback((): number | null => {
    const flow = flowRef.current;
    if (!flow) return null;
    const { shift } = geo.current;
    const left = flow.getBoundingClientRect().left;
    let fallback: number | null = null;
    for (const el of Array.from(flow.querySelectorAll<HTMLElement>("[data-p]"))) {
      const x = el.getBoundingClientRect().left - left;
      const index = Number(el.dataset.p);
      if (x >= spread * shift - 2) return index;
      fallback = index;
    }
    return fallback;
  }, [spread]);

  // After every turn: note the place, and read off which scanned pages are showing.
  useEffect(() => {
    const flow = flowRef.current;
    if (!flow || !paras) return;
    const { shift, col, gap, per } = geo.current;
    const left = flow.getBoundingClientRect().left;
    const pins = Array.from(flow.querySelectorAll<HTMLElement>(".pb")).map((el) => ({ leaf: Number(el.dataset.leaf), printed: el.dataset.n ?? "", x: el.getBoundingClientRect().left - left }));
    const shown: Array<{ leaf: number; printed: string }> = [];
    for (let c = 0; c < per; c += 1) {
      const end = spread * shift + c * (col + gap) + col;
      const hit = [...pins].reverse().find((p) => p.x < end);
      shown.push(hit ? { leaf: hit.leaf, printed: hit.printed } : { leaf: book.parts[part].firstLeaf, printed: "" });
    }
    setLeaves(shown);
    const para = firstShown();
    if (para !== null) keep((now) => (now.last?.part === part && now.last.para === para ? now : { ...now, last: { part, para } }));
  }, [spread, paras, part, two, size, book.parts, firstShown, keep]);

  // Fetch the next part a little before it is needed.
  useEffect(() => {
    if (spread >= spreads - 2 && part + 1 < book.parts.length) void load(part + 1);
  }, [spread, spreads, part, book.parts.length, load]);

  /**
   * Turn one leaf over in front of the reader. The leaf is ten strips hinged to one another, so its outer edge lifts
   * first and the paper bends over the gutter before it lies down. The page underneath has already changed.
   */
  const flip = useCallback((dir: 1 | -1, from: number, to: number, quick = false) => {
    const flow = flowRef.current;
    const anim = animRef.current;
    const sheet = sheetRef.current;
    const bookEl = bookRef.current;
    if (!flow || !anim || !sheet || !bookEl) return;
    const { col, gap } = geo.current;
    const pitch = col + gap;
    const box = flow.getBoundingClientRect();
    const pad = getComputedStyle(sheet);
    const half = bookEl.clientWidth / 2;
    const heads = Array.from(bookEl.querySelectorAll<HTMLElement>(":scope > .rd-head"));

    /** One page of the open book as it stands: the paragraphs in that column, set where the columns put them. */
    const page = (column: number, side: "l" | "r") => {
      const left = box.left + column * pitch;
      const pg = document.createElement("div");
      pg.className = `rd-pg ${side}`;
      pg.style.width = `${half}px`;
      const win = document.createElement("div");
      win.className = "rd-pg-col";
      const flat = document.createElement("div");
      flat.className = "rd-flow";
      flat.lang = flow.lang;
      flat.style.height = `${flow.clientHeight}px`;
      // The lines of a paragraph, each as the column it sits in and where it starts and ends. A paragraph's own box cannot say this, because the part of it in a column is drawn down to the foot of that column.
      const linesOf = (el: Element) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const seen = new Map<string, { early: boolean; here: boolean; bottom: number }>();
        for (const r of Array.from(range.getClientRects())) {
          if (r.height < 2) continue;
          const early = r.left < left - gap / 2;
          const here = !early && r.left < left + col + gap / 2;
          const key = `${early ? "a" : here ? "b" : "c"}${Math.round(r.top)}`;
          const line = seen.get(key);
          if (line) line.bottom = Math.max(line.bottom, r.bottom);
          else seen.set(key, { early, here, bottom: r.bottom });
        }
        return Array.from(seen.values());
      };
      const kept: Element[] = [];
      for (const child of Array.from(flow.children)) {
        const rects = Array.from(child.getClientRects());
        if (!rects.length || rects[rects.length - 1].left < left - pitch / 2) continue;
        if (rects[0].left > left + pitch / 2) break;
        const here = rects.filter((r) => Math.abs(r.left - left) < pitch / 2);
        if (!here.length) continue;
        const copy = child.cloneNode(true) as HTMLElement;
        if (!kept.length) {
          // A paragraph that began on the page before is pulled up by the lines already read there.
          const before = rects[0].left < left - pitch / 2 ? linesOf(child).filter((l) => l.early).length * parseFloat(getComputedStyle(child).lineHeight) : 0;
          copy.style.marginTop = "0";
          flat.style.transform = `translateY(${here[0].top - box.top - before}px)`;
        }
        kept.push(child);
        flat.appendChild(copy);
      }
      let used = flow.clientHeight;
      const last = kept[kept.length - 1];
      if (last) {
        const lines = linesOf(last).filter((l) => l.here);
        const rects = Array.from(last.getClientRects());
        // Only a paragraph that runs on to the next page needs cutting off after its last line here.
        if (lines.length && rects[rects.length - 1].left > left + pitch / 2) used = Math.max(...lines.map((l) => l.bottom)) - box.top + 1;
      }
      win.style.cssText = `left:${parseFloat(pad.paddingLeft)}px;top:${parseFloat(pad.paddingTop)}px;width:${col}px;height:${Math.ceil(used)}px`;
      win.appendChild(flat);
      pg.appendChild(win);
      const head = heads.find((el) => el.classList.contains(side));
      if (head) pg.appendChild(head.cloneNode(true));
      return pg;
    };

    const forward = dir === 1;
    const front = page(from * 2 + (forward ? 1 : 0), forward ? "r" : "l");
    const back = page(to * 2 + (forward ? 0 : 1), forward ? "l" : "r");
    const still = page(from * 2 + (forward ? 0 : 1), forward ? "l" : "r");

    const count = 10;
    const wide = half / count;
    const shades: HTMLElement[] = [];
    const face = (pg: HTMLElement, isFront: boolean, k: number) => {
      const el = document.createElement("div");
      el.className = `rd-face ${isFront ? "front" : "back"}`;
      const slice = pg.cloneNode(true) as HTMLElement;
      slice.style.left = `${0.5 - (isFront === forward ? k * wide : half - (k + 1) * wide)}px`;
      // The paper darkens where it turns away from the light: towards its free edge on the front, towards the gutter on the back.
      const dark = (x: number) => (isFront ? 0.3 * Math.pow(x, 1.3) : 0.04 + 0.2 * Math.pow(1 - x, 1.2));
      const shade = document.createElement("div");
      shade.className = "rd-shade";
      shade.style.background = `linear-gradient(${isFront === forward ? "to right" : "to left"}, rgb(0 0 0 / ${dark(k / count).toFixed(3)}), rgb(0 0 0 / ${dark((k + 1) / count).toFixed(3)}))`;
      shades.push(shade);
      el.append(slice, shade);
      return el;
    };
    const strips: HTMLElement[] = [];
    for (let k = 0; k < count; k++) {
      const strip = document.createElement("div");
      strip.className = "rd-strip";
      strip.style.width = `${wide}px`;
      strip.style.transformOrigin = forward ? "0 50%" : "100% 50%";
      strip.style.left = k === 0 ? (forward ? "50%" : `calc(50% - ${wide}px)`) : forward ? "100%" : "-100%";
      strip.append(face(front, true, k), face(back, false, k));
      if (k) strips[k - 1].appendChild(strip);
      strips.push(strip);
    }
    // Shadows the lifted leaf throws: on the page it is leaving, and on the page it is coming down on.
    const under = document.createElement("div");
    under.className = `rd-cast ${forward ? "r" : "l"} near`;
    const over = document.createElement("div");
    over.className = `rd-cast ${forward ? "l" : "r"} far`;
    anim.replaceChildren(still, under, over, strips[0]);
    anim.hidden = false;
    busy.current = true;

    const ease = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
    // The gutter end of the leaf starts late and the free edge arrives early, and the difference is the bend.
    const spine = (t: number) => 180 * ease((t - 0.14) / 0.86);
    const tip = (t: number) => 180 * ease(t / 0.78);
    const times = Array.from({ length: 41 }, (_, i) => i / 40);
    const sign = forward ? -1 : 1;
    const run = { duration: quick ? 560 : 920, easing: "linear", fill: "forwards" as const };
    const main = strips[0].animate(times.map((t) => ({ transform: `translateZ(1px) rotateY(${(sign * spine(t)).toFixed(2)}deg)` })), run);
    const bend = times.map((t) => ({ transform: `rotateY(${((sign * (tip(t) - spine(t))) / (count - 1)).toFixed(3)}deg)` }));
    strips.slice(1).forEach((el) => el.animate(bend, run));
    const lit = times.map((t) => ({ opacity: Math.pow(Math.sin(Math.PI * t), 0.9).toFixed(3) }));
    shades.forEach((el) => el.animate(lit, run));
    under.animate(times.map((t) => ({ opacity: Math.pow(Math.sin(Math.PI * Math.min(1, t / 0.7)), 1.2).toFixed(3) })), run);
    over.animate(times.map((t) => ({ opacity: (0.8 * Math.pow(Math.sin(Math.PI * Math.max(0, (t - 0.45) / 0.55)), 1.2)).toFixed(3) })), run);

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      anim.hidden = true;
      anim.replaceChildren();
      busy.current = false;
      const next = queued.current;
      queued.current = 0;
      if (next) requestAnimationFrame(() => turnRef.current(next, true));
    };
    main.finished.then(finish, finish);
    window.setTimeout(finish, run.duration + 250);
  }, []);

  const turn = useCallback(
    (dir: 1 | -1, quick = false) => {
      if (!paras) return;
      // A second click while the leaf is still in the air is kept, and turns the next one as soon as it lands.
      if (busy.current) {
        queued.current = dir;
        return;
      }
      const to = spread + dir;
      if (to >= 0 && to < spreads) {
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (two && !still) flip(dir, spread, to, quick || queued.current !== 0);
        setTool(null);
        window.getSelection()?.removeAllRanges();
        setSpread(to);
      } else if (dir === 1 && part + 1 < book.parts.length) void open(part + 1, { para: 0 });
      else if (dir === -1 && part > 0) void open(part - 1, { end: true });
    },
    [paras, spread, spreads, two, part, book.parts.length, flip, open],
  );
  useEffect(() => {
    turnRef.current = turn;
  }, [turn]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT") return;
      if (e.key === "Escape") {
        if (drawer) setDrawer("");
        else setTool(null);
      } else if (e.key === "ArrowRight" || e.key === "PageDown" || (e.key === " " && target.tagName !== "BUTTON" && target.tagName !== "A")) {
        e.preventDefault();
        turn(1);
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        turn(-1);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [turn, drawer]);

  // A browser's own find or a dragged selection can scroll the hidden columns into view. Turn to that page instead.
  const onSheetScroll = () => {
    const sheet = sheetRef.current;
    if (!sheet || sheet.scrollLeft === 0) return;
    const moved = Math.round(sheet.scrollLeft / geo.current.shift);
    sheet.scrollLeft = 0;
    if (moved) setSpread((now) => Math.max(0, Math.min(spreads - 1, now + moved)));
  };

  // Swipe to turn on a touch screen.
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    swipe.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const from = swipe.current;
    swipe.current = null;
    if (!from || !window.getSelection()?.isCollapsed) return;
    const dx = e.changedTouches[0].clientX - from.x;
    const dy = e.changedTouches[0].clientY - from.y;
    if (Math.abs(dx) > 56 && Math.abs(dy) < 48) turn(dx < 0 ? 1 : -1);
  };

  /** The paragraphs a selection touches, as ranges of characters. */
  const picked = (): Array<Omit<Highlight, "id">> => {
    const sel = window.getSelection();
    const flow = flowRef.current;
    if (!sel || sel.isCollapsed || !flow || sel.rangeCount === 0) return [];
    const range = sel.getRangeAt(0);
    if (!flow.contains(range.commonAncestorContainer)) return [];
    const out: Array<Omit<Highlight, "id">> = [];
    for (const p of Array.from(flow.querySelectorAll<HTMLElement>("[data-p]"))) {
      if (!range.intersectsNode(p)) continue;
      const length = p.textContent?.length ?? 0;
      const start = p.contains(range.startContainer) ? offsetIn(p, range.startContainer, range.startOffset) : 0;
      const end = p.contains(range.endContainer) ? offsetIn(p, range.endContainer, range.endOffset) : length;
      if (end > start) out.push({ part, para: Number(p.dataset.p), start, end, text: (p.textContent ?? "").slice(start, end) });
    }
    return out;
  };

  const onRelease = (e: React.PointerEvent | React.KeyboardEvent) => {
    const bookEl = bookRef.current;
    if (!bookEl) return;
    const box = bookEl.getBoundingClientRect();
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && picked().length) {
      const r = sel.getRangeAt(0).getBoundingClientRect();
      setTool({ x: Math.max(70, Math.min(box.width - 70, r.left + r.width / 2 - box.left)), y: Math.max(8, r.top - box.top - 46) });
      return;
    }
    const mark = (e.target as HTMLElement).closest?.("mark[data-mark]") as HTMLElement | null;
    if (mark) {
      const r = mark.getBoundingClientRect();
      setTool({ x: Math.max(70, Math.min(box.width - 70, r.left + r.width / 2 - box.left)), y: Math.max(8, r.top - box.top - 46), remove: mark.dataset.mark });
      return;
    }
    setTool(null);
  };

  // A click on a page turns it: the right-hand page forward and the left-hand page back. A click on the text waits a moment, in case it is the first half of a double click that selects a word.
  const hadTool = useRef(false);
  const waiting = useRef(0);
  const onBookClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    window.clearTimeout(waiting.current);
    if (target.closest("a, button, mark, .rd-tool") || !window.getSelection()?.isCollapsed || hadTool.current || e.detail > 1) return;
    const box = bookRef.current?.getBoundingClientRect();
    if (!box) return;
    const dir = e.clientX > box.left + box.width * (two ? 0.5 : 0.36) ? 1 : -1;
    if (!target.closest("[data-p]")) turn(dir);
    else waiting.current = window.setTimeout(() => window.getSelection()?.isCollapsed && turn(dir), 210);
  };

  const highlight = () => {
    const ranges = picked();
    if (!ranges.length) return;
    keep((now) => {
      let marks = now.marks;
      for (const r of ranges) {
        // A new highlight swallows the ones it overlaps in the same paragraph.
        const over = marks.filter((m) => m.part === r.part && m.para === r.para && m.start <= r.end && m.end >= r.start);
        const start = Math.min(r.start, ...over.map((m) => m.start));
        const end = Math.max(r.end, ...over.map((m) => m.end));
        const text = cache.current.get(r.part)?.[r.para]?.t.slice(start, end) ?? r.text;
        marks = [...marks.filter((m) => !over.includes(m)), { id: `${r.part}-${r.para}-${start}-${end}`, part: r.part, para: r.para, start, end, text }];
      }
      return { ...now, marks };
    });
    window.getSelection()?.removeAllRanges();
    setTool(null);
  };

  const unmark = (id: string) => {
    keep((now) => ({ ...now, marks: now.marks.filter((m) => m.id !== id) }));
    setTool(null);
  };

  const goTo = (place: Place) => {
    setDrawer("");
    if (place.part === part && flowRef.current) {
      aim.current = { para: place.para };
      settle();
    } else void open(place.part, { para: place.para });
  };

  const ribbonHere = Boolean(kept.ribbon && kept.ribbon.part === part && paras && ribbonSpread(flowRef.current, kept.ribbon.para, geo.current) === spread);
  const setRibbon = () => {
    if (ribbonHere) keep((now) => ({ ...now, ribbon: null }));
    else {
      const para = firstShown();
      if (para !== null) keep((now) => ({ ...now, ribbon: { part, para } }));
    }
  };

  const scrub = (value: number) => {
    const at = (value / 1000) * book.chars;
    let i = book.parts.length - 1;
    while (i > 0 && before[i] > at) i -= 1;
    const share = Math.max(0, Math.min(0.999, (at - before[i]) / Math.max(1, book.parts[i].chars)));
    if (i === part) {
      setSpread(Math.min(spreads - 1, Math.floor(share * spreads)));
    } else void open(i, { share });
  };

  const partMarks = useMemo(() => {
    const byPara = new Map<number, Highlight[]>();
    for (const m of kept.marks) if (m.part === part) byPara.set(m.para, [...(byPara.get(m.para) ?? []), m]);
    return byPara;
  }, [kept.marks, part]);
  const none = useMemo<Highlight[]>(() => [], []);
  const short = book.title.split(":")[0];
  const pageLabel = (l: { leaf: number; printed: string }) => (l.printed ? `Page ${l.printed}` : `Scan page ${l.leaf + 1}`);
  const sortedMarks = [...kept.marks].sort((a, b) => a.part - b.part || a.para - b.para || a.start - b.start);

  return (
    <div className="reader" data-c="reading" style={{ "--rd-size": `${size}px`, "--done": done, "--h": book.hue } as React.CSSProperties}>
      <header className="rd-bar">
        <Link href={book.href} className="rd-back" aria-label={`Close the reader and go back to ${short}`}>
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path d="M11 3.5 5.5 9l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>
            <b>{short}</b>
            <i>{book.author}</i>
          </span>
        </Link>
        <div className="rd-tools">
          <button type="button" aria-expanded={drawer === "contents"} onClick={() => setDrawer(drawer === "contents" ? "" : "contents")}>
            Contents
          </button>
          <button type="button" aria-expanded={drawer === "marks"} onClick={() => setDrawer(drawer === "marks" ? "" : "marks")}>
            Highlights{kept.marks.length ? ` ${kept.marks.length}` : ""}
          </button>
          {kept.ribbon && !ribbonHere ? (
            <button type="button" onClick={() => kept.ribbon && goTo(kept.ribbon)}>
              Go to bookmark
            </button>
          ) : null}
          <button type="button" className="rd-icon" aria-pressed={ribbonHere} aria-label={ribbonHere ? "Take the bookmark out" : "Put the bookmark here"} title={ribbonHere ? "Take the bookmark out" : "Put the bookmark here"} onClick={setRibbon}>
            <svg width="16" height="18" viewBox="0 0 16 18" aria-hidden="true">
              <path d="M3.5 1.75h9v14.5L8 12.400l-4.500 3.850z" fill={ribbonHere ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
            </svg>
          </button>
          <span className="rd-sizes" role="group" aria-label="Size of the text">
            <button type="button" aria-label="Smaller text" disabled={kept.size <= 0} onClick={() => bump(-1)}>
              A
            </button>
            <button type="button" aria-label="Larger text" disabled={kept.size >= SIZES.length - 1} onClick={() => bump(1)}>
              A
            </button>
          </span>
        </div>
      </header>

      <div className="rd-stage" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <button type="button" className="rd-edge l" aria-label="Turn back a page" disabled={spread === 0 && part === 0} onClick={() => turn(-1)} />
        <div className={`rd-book${two ? " two" : ""}${fading ? " fading" : ""}`} ref={bookRef} onPointerDown={() => (hadTool.current = Boolean(tool))} onClick={onBookClick}>
          <div className="rd-sheet" ref={sheetRef} onScroll={onSheetScroll}>
            <div
              className={`rd-flow${two ? "" : " slide"}`}
              ref={flowRef}
              lang={book.lang}
              style={{ transform: `translateX(${-spread * geo.current.shift}px)` }}
              onPointerUp={onRelease}
              onKeyUp={onRelease}
            >
              {part === 0 && paras ? (
                <section className="rd-title">
                  <p className="yr">{book.edition ?? book.year}</p>
                  <h1>{short}</h1>
                  {book.title.includes(":") ? <p className="sub">{book.title.split(/:\s*/, 2)[1]}</p> : null}
                  <p className="by">{book.author}</p>
                  <p className="note">
                    This text was read by machine from the copy scanned by the Internet Archive, so it has misprints the book does not. The small numbers in the text are the pages of the book, and the page numbers under each page open the scan.
                  </p>
                </section>
              ) : null}
              {paras?.map((p, i) => <Paragraph key={`${part}-${i}`} index={i} para={p} marks={partMarks.get(i) ?? none} scan={book.identifier} />)}
            </div>
          </div>
          <div className="rd-anim" ref={animRef} hidden aria-hidden="true" />
          {two ? <div className="rd-gutter" aria-hidden="true" /> : null}
          <p className="rd-head l" aria-hidden="true">
            {book.author}
          </p>
          {two ? (
            <p className="rd-head r" aria-hidden="true">
              {chapter || short}
            </p>
          ) : null}
          {leaves.filter((l, i) => i === 0 || l.leaf !== leaves[0].leaf).map((l, i) => (
            <a key={i} className={`rd-folio ${i === 0 ? "l" : "r"}`} href={scanUrl(book.identifier, l.leaf)} target="_blank" rel="noreferrer" aria-label={`${pageLabel(l)}, open the scan of this page at the Internet Archive`}>
              {pageLabel(l)}
            </a>
          ))}
          {ribbonHere ? <span className="rd-ribbon" aria-hidden="true" /> : null}
          {tool ? (
            <div className="rd-tool" style={{ left: tool.x, top: tool.y }}>
              {tool.remove ? (
                <button type="button" onClick={() => tool.remove && unmark(tool.remove)}>
                  Remove highlight
                </button>
              ) : (
                <button type="button" onPointerDown={(e) => e.preventDefault()} onClick={highlight}>
                  Highlight
                </button>
              )}
            </div>
          ) : null}
          {failed ? <p className="rd-fail">This part of the book did not load. Check the connection and turn the page again.</p> : null}
        </div>
        <button type="button" className="rd-edge r" aria-label="Turn the page" disabled={spread >= spreads - 1 && part >= book.parts.length - 1} onClick={() => turn(1)} />
      </div>

      <footer className="rd-foot">
        <button type="button" className="rd-step" aria-label="Turn back a page" disabled={spread === 0 && part === 0} onClick={() => turn(-1)}>
          <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true">
            <path d="M11 3.5 5.5 9l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <input
          type="range"
          min={0}
          max={1000}
          value={Math.round(done * 1000)}
          aria-label="Place in the book"
          aria-valuetext={`${Math.round(done * 100)} percent${chapter ? `, ${chapter}` : ""}`}
          onChange={(e) => scrub(Number(e.target.value))}
          style={{ "--at": `${done * 100}%` } as React.CSSProperties}
        />
        <span className="rd-where" aria-live="polite">
          {Math.round(done * 100)}%{chapter ? ` · ${chapter}` : ""}
        </span>
        <button type="button" className="rd-step" aria-label="Turn the page" disabled={spread >= spreads - 1 && part >= book.parts.length - 1} onClick={() => turn(1)}>
          <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true">
            <path d="M7 3.5 12.5 9 7 14.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </footer>

      <aside className={`rd-drawer${drawer ? " open" : ""}`} inert={!drawer} aria-label={drawer === "marks" ? "Your highlights" : "Contents"}>
        <div className="rd-drawer-head">
          <h2>{drawer === "marks" ? "Your highlights" : "Contents"}</h2>
          <button type="button" onClick={() => setDrawer("")}>
            Close
          </button>
        </div>
        {drawer === "marks" ? (
          sortedMarks.length ? (
            <>
              <ul>
                {sortedMarks.map((m) => (
                  <li key={m.id}>
                    <button type="button" className="quote" onClick={() => goTo({ part: m.part, para: m.para })}>
                      {m.text.length > 220 ? `${m.text.slice(0, 220).trimEnd()}…` : m.text}
                    </button>
                    <button type="button" className="drop" onClick={() => unmark(m.id)}>
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
              <p className="rd-kept">Highlights and your bookmark are kept in this browser only.</p>
            </>
          ) : (
            <p className="rd-kept">Select any words on the page and press Highlight. What you mark is kept in this browser only.</p>
          )
        ) : (
          <ul>
            {(chapters.length ? chapters : book.parts.map((p, i) => ({ ...p, i, title: `Part ${i + 1}` }))).map((c) => (
              <li key={c.i}>
                <button type="button" className="quote" aria-current={c.i === [...chapters].reverse().find((x) => x.i <= part)?.i ? "true" : undefined} onClick={() => goTo({ part: c.i, para: 0 })}>
                  {c.title}
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>
      {drawer ? <button type="button" className="rd-scrim" aria-label="Close" onClick={() => setDrawer("")} /> : null}
    </div>
  );

  function bump(by: number) {
    const para = firstShown();
    if (para !== null) aim.current = { para };
    keep((now) => ({ ...now, size: Math.max(0, Math.min(SIZES.length - 1, now.size + by)) }));
  }
}

/** The spread a paragraph starts on, for showing the ribbon on the right pages. */
function ribbonSpread(flow: HTMLElement | null, para: number, g: { col: number; gap: number; per: number }): number {
  const el = flow?.querySelector<HTMLElement>(`[data-p="${para}"]`);
  if (!flow || !el) return -1;
  return Math.floor(Math.round((el.getBoundingClientRect().left - flow.getBoundingClientRect().left) / (g.col + g.gap)) / g.per);
}
