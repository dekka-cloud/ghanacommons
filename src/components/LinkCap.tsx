"use client";

import { useState } from "react";

/**
 * A run of links that shows its first dozen (six on a phone) and keeps the rest behind a button,
 * so a people or a region with a hundred connected records does not end its page in a wall of names.
 */
export function LinkCap({ count, children }: { count: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="linkcap" data-open={open || undefined} data-many={count > 12 || undefined} data-some={count > 6 || undefined}>
      {children}
      {count > 6 ? (
        <button type="button" className="linkcap-more" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? "Show fewer" : `Show all ${count}`}
        </button>
      ) : null}
    </span>
  );
}
