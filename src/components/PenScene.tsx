"use client";

import { useId } from "react";
import type { Scene } from "@/lib/footer-art";

/**
 * A pen-and-print drawing: the colour laid down a little out of register, then the pen line drawn on over it. Every
 * line gets pathLength 1, so the stylesheet can draw it in with one dash; colour laid in its own right (class "c")
 * is left to fade in under it. Give it a new key to draw it again.
 */
export function PenScene({ scene }: { scene: Scene }) {
  const id = useId().replace(/:/g, "");
  const line = scene.ink.replace(/<(path|circle|rect|ellipse)(?![^>]*(?:fill="currentColor"|class=))/g, '<$1 pathLength="1" class="stroke"');
  return (
    <svg viewBox="0 0 240 240" aria-hidden="true">
      <defs>
        <filter id={`pen-${id}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="4" />
          <feDisplacementMap in="SourceGraphic" scale="2.6" />
        </filter>
        <filter id={`grain-${id}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="1" seed="2" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.9 1.25" result="a" />
          <feComposite in="SourceGraphic" in2="a" operator="in" />
        </filter>
      </defs>
      <g className="tint" filter={`url(#grain-${id})`} dangerouslySetInnerHTML={{ __html: scene.tint }} />
      <g className="ink" filter={`url(#pen-${id})`} dangerouslySetInnerHTML={{ __html: line }} />
    </svg>
  );
}
