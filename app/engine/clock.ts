import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { registerEasing } from "./easing";

/* ============================================================
   L'horloge unique du site.
   ticker GSAP -> Lenis -> ScrollTrigger -> scène WebGL.
   Aucun module ne doit ouvrir sa propre boucle requestAnimationFrame
   ni écouter "scroll" : deux horloges se décalent d'une image et la
   silhouette du hero se détacherait de son décor.
   ============================================================ */

/** Hauteur réservée à la navigation fixe, identique à scroll-padding-top. */
export const NAV_OFFSET = 80;

let lenis: Lenis | null = null;

export function registerPlugins() {
  gsap.registerPlugin(ScrollTrigger);
  registerEasing();
}

function driveLenis(time: number) {
  /* GSAP compte en secondes, Lenis en millisecondes */
  lenis?.raf(time * 1000);
}

export function startClock(): Lenis {
  registerPlugins();
  lenis = new Lenis({
    autoRaf: false,
    lerp: 0.12,
    /* Au doigt, le défilement natif reste le plus précis */
    syncTouch: false,
  });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(driveLenis);
  /* Sans cela, GSAP rattrape les images lentes et saute par rapport à Lenis */
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

export function stopClock() {
  gsap.ticker.remove(driveLenis);
  lenis?.destroy();
  lenis = null;
}

/** Suspend le défilement pendant qu'un calque plein écran est ouvert. */
export function holdScroll(isHeld: boolean) {
  if (isHeld) lenis?.stop();
  else lenis?.start();
}

export function onTick(callback: (time: number, deltaMs: number) => void) {
  gsap.ticker.add(callback);
  return () => gsap.ticker.remove(callback);
}

/** Conduit la caméra jusqu'à un lieu, puis y place le focus clavier. */
export function travelTo(id: string, { isInstant = false } = {}) {
  const target = document.getElementById(id);
  if (!target) return;

  /* Le hero est collant : son sommet, c'est le haut de la page */
  const isTop = id === "hero";
  const giveFocus = () => {
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  };

  if (lenis) {
    /* Lenis applique lui-même scroll-padding-top et scroll-margin-top */
    lenis.scrollTo(isTop ? 0 : target, {
      immediate: isInstant,
      duration: 1.1,
      easing: (t: number) => 1 - Math.pow(1 - t, 4),
      onComplete: isInstant ? undefined : giveFocus,
    });
  } else {
    if (isTop) window.scrollTo(0, 0);
    else target.scrollIntoView();
    if (!isInstant) giveFocus();
  }
}

/** Conduit la page à une hauteur précise, pour un repère sans élément à viser. */
export function travelToOffset(top: number) {
  if (lenis) lenis.scrollTo(top, { duration: 1.1, easing: (t: number) => 1 - Math.pow(1 - t, 4) });
  else window.scrollTo(0, top);
}
