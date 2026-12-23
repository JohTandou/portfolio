"use client";

import { gsap } from "gsap";
import { useEffect, useRef } from "react";
import { voyage } from "../engine/journey";
import { clamp, smooth, startRide, type RideShot, type RideView } from "../engine/ride";
import { CORRIDOR, pauseAt, stepFrom, VANISHING_POINT } from "../engine/strip";

/** Où chaque chiffre se tient debout dans le couloir, en part du cadre : jamais
 *  deux fois la même place de suite. Sa taille est donnée par --stature. */
const FOOTHOLDS = [
  { x: 0.045, y: 0.84 }, { x: 0.045, y: 0.93 }, { x: 0.25, y: 0.8 }, { x: 0.045, y: 0.9 }, { x: 0.2, y: 0.95 },
];
const NARROW_FOOTHOLD = { x: 0.052, y: 0.9 };

/** Le premier trajet : l'avancée dans le couloir, ses chiffres, puis le plan
 *  projeté au-dessus de la table. */
export function useVoyage(shots: readonly RideShot[]) {
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const steps = [...wrapper.querySelectorAll<HTMLElement>("[data-step]")];
    const figures = [...wrapper.querySelectorAll<HTMLElement>("[data-figure]")];
    const sign = wrapper.querySelector<HTMLElement>("[data-sign]")!;
    const projector = wrapper.querySelector<HTMLElement>("[data-projector]");
    let signWidth = 0;
    let stepCenters: number[] = [];

    /** Les chiffres viennent du fond du couloir, passent, et sortent du champ. */
    function placeFigures({ rects, width, height, isNarrow, isStill }: RideView) {
      const corridor = rects[CORRIDOR];
      const from = {
        x: corridor.x + VANISHING_POINT.x * corridor.width,
        y: corridor.y + VANISHING_POINT.y * corridor.height,
      };
      /* Pendant un trajet, ils restent attachés au couloir */
      const drift = (CORRIDOR - voyage.place) * width;
      figures.forEach((figure, index) => {
        const foothold = isNarrow ? NARROW_FOOTHOLD : FOOTHOLDS[index % FOOTHOLDS.length];
        const passed = voyage.step - index;
        /* Sur téléphone, le bandeau est étroit : un chiffre qui grandirait autant
           sortirait coupé, il s'efface donc plus tôt */
        const scale = passed < 0 ? 1 / (1 - passed * 2.4) : 1 + passed * (isNarrow ? 0.5 : 1.5);
        const [fades, gone] = isNarrow ? [0.12, 0.42] : [0.3, 0.62];
        const opacity = isStill
          ? Number(Math.round(voyage.step) === index || (index === 0 && voyage.step < 0))
          : smooth(-0.85, -0.3, passed) * (1 - smooth(fades, gone, passed));
        const target = { x: foothold.x * width + drift, y: foothold.y * height };
        gsap.set(figure, {
          x: isStill ? target.x : from.x + (target.x - from.x) * scale,
          y: isStill ? target.y : from.y + (target.y - from.y) * scale,
          scale: isStill ? 1 : scale,
          autoAlpha: index === figures.length - 1 && passed >= 0
            ? 1 - smooth(1.02, 1.4, voyage.place) : opacity,
        });
      });
    }

    const stopRide = startRide({
      wrapper,
      shots,
      state: voyage,
      corridor: CORRIDOR,
      handsOver: true,
      onMeasure({ isNarrow, screen }, topOf) {
        signWidth = sign.offsetWidth;
        /* Sur téléphone, on lit une mission dès son titre, pas à son milieu */
        stepCenters = steps.map((step) => topOf(step) + (isNarrow ? screen * 0.18 : step.offsetHeight / 2));
      },
      onAdvance({ scroll, screen, isNarrow, isStill }) {
        voyage.step = pauseAt(stepFrom(stepCenters, scroll + screen * (isNarrow ? 0.62 : 0.55)));
        return isStill || steps.length < 2 ? 0 : clamp(voyage.step / (steps.length - 1));
      },
      onReport(view) {
        placeFigures(view);
        /* L'enseigne traverse l'écran avec le mur qui sépare le couloir de l'atelier */
        const passing = clamp(voyage.place - CORRIDOR);
        const signX = view.width - (view.width + signWidth) * passing;
        gsap.set(sign, { x: signX, autoAlpha: passing > 0 && passing < 1 ? 1 : 0 });
        if (projector) {
          /* Le plan s'éteint avant que la caméra ne quitte la table */
          const start = view.isNarrow ? 0.14 : 0.02;
          const shown = view.isStill ? Number(view.leaving <= 0) : smooth(1.8, 1.995, voyage.place) * (1 - smooth(start, start + 0.18, view.leaving));
          const hidden = 100 - shown * 100;
          gsap.set(projector, { clipPath: `inset(0% 0% ${hidden}% 0%)` });
        }
      },
      loadScene: (parts) => import("../scene/voyage").then(({ createVoyageScene }) => createVoyageScene(parts)),
    });

    return () => {
      stopRide();
      voyage.step = -1;
    };
  }, [shots]);

  return wrapperRef;
}
