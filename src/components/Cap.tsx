"use client";

import { Children, useEffect, useRef, useState } from "react";

/**
 * A list that shows only its first few items on a phone, with a button under it for the rest.
 * On wider screens it is a plain list and the button is never shown.
 */
export function Cap({ cap, noun, more, className = "rows", children, ...rest }: { cap?: number; noun?: string; /** The button's words, for a list that is itself only part of a longer one. */ more?: string; className?: string; children: React.ReactNode } & Omit<React.HTMLAttributes<HTMLDivElement>, "className" | "children">) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const count = Children.toArray(children).length;
  const capped = cap !== undefined && count > cap;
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
        {children}
      </div>
      {capped ? (
        <button type="button" className="show-all" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? "Show fewer" : (more ?? `Show all ${count}${noun ? ` ${noun}` : ""}`)}
        </button>
      ) : null}
    </>
  );
}
