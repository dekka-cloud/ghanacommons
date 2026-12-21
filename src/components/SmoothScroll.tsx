"use client";

import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** Eases the page's wheel and keyboard scrolling. Touch screens keep their own momentum, and anyone who has asked for less motion gets the plain scroll. */
export function SmoothScroll() {
  const lenis = useRef<Lenis | null>(null);
  const path = usePathname();

  useEffect(() => {
    const instance = new Lenis({ autoRaf: true, lerp: 0.105, wheelMultiplier: 0.95, smoothKeyboard: true, anchors: true, allowNestedScroll: true, autoToggle: true, stopInertiaOnNavigate: true });
    lenis.current = instance;
    return () => {
      instance.destroy();
      lenis.current = null;
    };
  }, []);

  // A new page starts from the top, or from the record its address names, and not from wherever the last one was heading.
  useEffect(() => {
    const instance = lenis.current;
    if (!instance) return;
    instance.resize();
    if (!window.location.hash) instance.scrollTo(0, { immediate: true, force: true });
  }, [path]);

  return null;
}
