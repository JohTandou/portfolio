"use client";

import { gsap } from "gsap";
import { useEffect, useRef } from "react";
import { resetBeacon } from "../engine/beacon";
import { travelToOffset } from "../engine/clock";
import { finale } from "../engine/journey";
import { clamp, smooth, startRide, type RideShot } from "../engine/ride";
import { pauseAt, stepFrom } from "../engine/strip";

/** Mêmes conditions que la scène collante de roadmap.css. */
const STAGED = "(min-width: 900px) and (min-aspect-ratio: 1/1) and (min-height: 600px) and (prefers-reduced-motion: no-preference)";
/** Sol mouillé agrandi quand la caméra s'abaisse vers lui. */
const FLOOR_ZOOM = 0.42;
const FLOOR_ANCHOR = 0.62;

/** Le dernier trajet : la mise au point sur la passerelle, puis la descente
 *  vers le sol du toit. */
export function useFinale(shots: readonly RideShot[]) {
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const roadmap = wrapper.querySelector<HTMLElement>("#roadmap")!;
    const stageText = roadmap.querySelector<HTMLElement>(".horizons__stage")!;
    const list = roadmap.querySelector<HTMLElement>(".horizons__list")!;
    const footer = wrapper.querySelector<HTMLElement>("#footer")!;
    const veil = wrapper.querySelector<HTMLElement>(".voyage__veil")!;
    const horizons = [...wrapper.querySelectorAll<HTMLElement>("[data-horizon]")];
    const ring = [...wrapper.querySelectorAll<HTMLButtonElement>("[data-ring]")];
    const stagedQuery = window.matchMedia(STAGED);
    const last = horizons.length - 1;

    let centers: number[] = [];
    let stage = { top: 0, course: 1 };
    let footerTop = Infinity;
    let scrolled = 0;
    /** Horizon survolé ou visé au clavier : la mise au point s'y essaie. */
    let aimed: number | null = null;

    function pullFocus() {
      finale.horizon = aimed ?? scrolled;
      const shown = Math.round(finale.horizon);
      horizons.forEach((horizon, index) => horizon.toggleAttribute("data-sharp", index === shown));
      ring.forEach((button, index) => {
        if (index === shown) button.setAttribute("aria-current", "true");
        else button.removeAttribute("aria-current");
      });
    }

    const controller = new AbortController();
    const { signal } = controller;
    ring.forEach((button, index) => {
      const aim = () => { aimed = index; pullFocus(); };
      const release = () => { aimed = null; pullFocus(); };
      button.addEventListener("pointerenter", aim, { signal });
      button.addEventListener("pointerleave", release, { signal });
      button.addEventListener("focus", () => button.matches(":focus-visible") && aim(), { signal });
      button.addEventListener("blur", release, { signal });
      button.addEventListener("click", () => {
        travelToOffset(stage.top + (stage.course * index) / last);
      }, { signal });
    });

    const stopRide = startRide({
      wrapper,
      shots,
      state: finale,
      narrowDelay: 0.25,
      onMeasure({ screen }, topOf) {
        stage = { top: topOf(roadmap), course: Math.max(roadmap.offsetHeight - screen, 1) };
        centers = horizons.map((horizon) => topOf(horizon) + horizon.offsetHeight / 2);
        footerTop = topOf(footer);
      },
      onReport({ scroll, screen, isNarrow, place }) {
        scrolled = stagedQuery.matches
          ? pauseAt(clamp((scroll - stage.top) / stage.course) * last)
          : Math.max(pauseAt(stepFrom(centers, scroll + screen * (isNarrow ? 0.72 : 0.5))), 0);
        pullFocus();
        /* Le texte attend que son mur soit arrivé, et s'éteint avant que la ville
           du contact ne passe derrière lui. En opacité seule : il reste lu par
           les lecteurs d'écran et atteignable au clavier. */
        const isStaged = stagedQuery.matches;
        gsap.set(stageText, { opacity: isStaged ? smooth(0.68, 0.84, place) * (1 - smooth(1.05, 1.24, place)) : 1 });
        /* Sur téléphone, le pied de page a sa propre image du toit : le bandeau
           s'éteint avant qu'elle n'arrive, on ne voit jamais deux antennes */
        gsap.set(veil, { backgroundColor: `rgb(10 14 20 / ${isNarrow ? smooth(footerTop - screen * 0.86, footerTop - screen * 0.52, scroll) : 0})` });
        gsap.set(list, { opacity: isStaged ? smooth(0.86, 0.97, place) : 1 });
      },
      onFrame(rects, { scroll, screen, height, width, isNarrow, isStill }) {
        finale.sink = isNarrow || isStill ? 0 : smooth(0, 1, (scroll - footerTop + screen) / screen);
        if (!finale.sink) return rects;
        /* Le bas de l'image ne bouge pas : l'horizon monte, le sol se découvre */
        const zoom = 1 + FLOOR_ZOOM * finale.sink;
        const anchor = width * FLOOR_ANCHOR;
        return rects.map((rect) => ({
          x: anchor + (rect.x - anchor) * zoom,
          y: height + (rect.y - height) * zoom,
          width: rect.width * zoom,
          height: rect.height * zoom,
        }));
      },
      loadScene: (parts) => import("../scene/finale").then(({ createFinaleScene }) => createFinaleScene(parts, footer)),
    });

    return () => {
      controller.abort();
      stopRide();
      resetBeacon();
      Object.assign(finale, { horizon: 0, sink: 0 });
    };
  }, [shots]);

  return wrapperRef;
}
