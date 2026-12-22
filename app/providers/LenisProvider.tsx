"use client";

import type Lenis from "lenis";
import { useEffect, useRef } from "react";
import { NAV_OFFSET, startClock, stopClock } from "../engine/clock";
import { useReducedMotion } from "./ReducedMotionProvider";

type LenisWindow = Window & { __lenis?: Lenis };

/** Section visée par l'adresse, pour qu'un lien partagé arrive au bon endroit. */
function findHashTarget(): HTMLElement | null {
  const id = decodeURIComponent(window.location.hash.slice(1));
  return id ? document.getElementById(id) : null;
}

/* Démarre l'horloge du site (GSAP + Lenis, voir app/engine/clock.ts).
   Un rechargement sans ancre arrive toujours en haut de page. */
export function LenisProvider({ children }: { children: React.ReactNode }) {
  const { isReducedMotion } = useReducedMotion();
  const originalScrollRestoration = useRef<ScrollRestoration>(
    typeof history !== "undefined" && "scrollRestoration" in history
      ? history.scrollRestoration
      : "auto",
  );

  useEffect(() => {
    /* Sans cela, le navigateur replace le visiteur à son ancienne position,
       en conflit avec l'état interne de Lenis. */
    const canRestore = "scrollRestoration" in history;
    if (canRestore) history.scrollRestoration = "manual";
    const restoration = originalScrollRestoration.current;
    const giveBack = () => {
      if (canRestore) history.scrollRestoration = restoration;
    };

    const target = findHashTarget();
    /* Le script d'en-tête a déjà coupé la restauration du navigateur : si la
       page n'est plus en haut, c'est que le visiteur a défilé avant ce
       démarrage (réseau lent). On ne lui reprend pas la main. */
    const start = window.scrollY;
    if (isReducedMotion) {
      if (target) target.scrollIntoView();
      else window.scrollTo(0, start);
      return giveBack;
    }

    const lenis = startClock();
    (window as LenisWindow).__lenis = lenis;
    if (target) lenis.scrollTo(target, { immediate: true, offset: -NAV_OFFSET });
    else lenis.scrollTo(start, { immediate: true });

    return () => {
      stopClock();
      delete (window as LenisWindow).__lenis;
      giveBack();
    };
  }, [isReducedMotion]);

  return <>{children}</>;
}
