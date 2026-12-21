"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export interface Stop {
  x: number;
  y: number;
  label: string;
  href?: string;
}

/**
 * Accra's trotro routes as the World Bank surveyed them, drawn out from Circle the first time the map comes into view,
 * with the big stations named on top.
 */
export function RouteMap({ w, h, routes, stops }: { w: number; h: number; routes: string[]; stops: Stop[] }) {
  const ref = useRef<SVGSVGElement>(null);
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setDrawn(true);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setDrawn(true), io.disconnect()), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <figure className="routes" data-drawn={drawn || undefined}>
      <svg ref={ref} viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Map of the trotro routes of Accra, which spread out from Circle">
        {routes.map((d, i) => (
          <path key={i} d={d} pathLength={1} style={{ transitionDelay: `${(i / routes.length) * 1.6}s` }} />
        ))}
        {stops.map((s) => {
          const label = (
            <>
              <circle cx={s.x} cy={s.y} r={6} />
              <text x={s.x + 13} y={s.y + 7}>
                {s.label}
              </text>
            </>
          );
          return s.href ? (
            <Link key={s.label} href={s.href} className="stop">
              {label}
            </Link>
          ) : (
            <g key={s.label} className="stop">
              {label}
            </g>
          );
        })}
      </svg>
      <figcaption className="t-small t-mute">Trotro routes in Accra as surveyed by the World Bank and Accra's transport authorities in 2015, CC BY 4.0.</figcaption>
    </figure>
  );
}
