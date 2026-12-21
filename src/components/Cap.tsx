"use client";

import { Children, useEffect, useRef, useState } from "react";

/**
 * A list that shows only its first few items on a phone, with a button under it for the rest.
 * On wider screens it is a plain list, unless `desk` is given: then a very long list shows that many
 * items on every screen and adds more each time the button is pressed.
 */
export function Cap({ cap, desk, noun, more, className = "rows", children, ...rest }: { cap?: number; /** How many to show on every screen before the button. */ desk?: number; noun?: string; /** The button's words, for a list that is itself only part of a longer one. */ more?: string; className?: string; children: React.ReactNode } & Omit<React.HTMLAttributes<HTMLDivElement>, "className" | "children">) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const items = Children.toArray(children);
  const count = items.length;
  const [shown, setShown] = useState(desk ?? count);
  const paged = desk !== undefined && count > desk;
  const capped = !paged && cap !== undefined && count > cap;
  // A link to an item past the first page shows enough pages to reach it.
  useEffect(() => {
    if (!paged || !desk) return;
    const id = decodeURIComponent(window.location.hash.slice(1));
    const at = id ? items.findIndex((item) => typeof item === "object" && item !== null && "key" in item && item.key === `.$${id}`) : -1;
    if (at >= shown) setShown(Math.ceil((at + 1) / desk) * desk);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paged, desk]);
  // A link that points at an item further down the list opens the list.
  useEffect(() => {
    if (!capped) return;
    const find = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (id && ref.current?.querySelector(`[id="${CSS.escape(id)}"]`)) setOpen(true);
    };
    find();
    window.addEventListener("hashchange", find);
    return () => window.removeEventListener("hashchange", find);
  }, [capped]);
  return (
    <>
      <div ref={ref} className={capped ? `${className} capped c${cap}` : className} data-open={open || undefined} {...rest}>
        {paged ? items.slice(0, shown) : children}
      </div>
      {paged ? (
        shown < count ? (
          <button type="button" className="more-btn" onClick={() => setShown((n) => n + (desk ?? 0))}>
            Show {Math.min(desk ?? 0, count - shown)} more of {count}
            {noun ? ` ${noun}` : ""}
          </button>
        ) : null
      ) : capped ? (
        <button type="button" className="show-all" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? "Show fewer" : (more ?? `Show all ${count}${noun ? ` ${noun}` : ""}`)}
        </button>
      ) : null}
    </>
  );
}
