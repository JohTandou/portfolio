"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef } from "react";
import { registerPlugins } from "../engine/clock";
import { dropTextOnArrival } from "../engine/fall";
import { voyage } from "../engine/journey";
import {
  CORRIDOR, layoutStrip, pauseAt, placeFrom, stepFrom, VANISHING_POINT, type PlateRect,
} from "../engine/strip";

const NARROW = "(max-width: 899px), (max-aspect-ratio: 1/1)";
/** Au retour vers le hero, les effets s'effacent sur cette part d'écran. */
const SETTLE = 0.3;
/** Où chaque chiffre se tient debout dans le couloir, en part du cadre : jamais
 *  deux fois la même place de suite. Sa taille est donnée par --stature. */
const FOOTHOLDS = [
  { x: 0.045, y: 0.84 }, { x: 0.045, y: 0.93 }, { x: 0.25, y: 0.8 }, { x: 0.045, y: 0.9 }, { x: 0.2, y: 0.95 },
];
const NARROW_FOOTHOLD = { x: 0.052, y: 0.9 };

export interface VoyageShot {
  /** Cadrage horizontal de l'image, comme object-position. */
  focus: { wide: number; narrow: number };
  mask: string;
}

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);
const smooth = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** Conduit la caméra du trajet : la bande d'images, les chiffres du couloir,
 *  puis la scène WebGL quand elle est prête. */
export function useVoyage(shots: readonly VoyageShot[]) {
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    registerPlugins();

    const frame = wrapper.querySelector<HTMLElement>(".voyage__frame")!;
    const plates = [...wrapper.querySelectorAll<HTMLElement>("[data-plate]")];
    const sections = [...wrapper.querySelectorAll<HTMLElement>(":scope > section")];
    const steps = [...wrapper.querySelectorAll<HTMLElement>("[data-step]")];
    const figures = [...wrapper.querySelectorAll<HTMLElement>("[data-figure]")];
    const sign = wrapper.querySelector<HTMLElement>("[data-sign]")!;
    const projector = wrapper.querySelector<HTMLElement>("[data-projector]");
    const narrowQuery = window.matchMedia(NARROW);
    const isStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 1;
    let height = 1;
    let screen = 1;
    let top = 0;
    let bottom = 0;
    let signWidth = 0;
    let sectionTops: number[] = [];
    let stepCenters: number[] = [];
    let rects: PlateRect[] = [];

    function measure() {
      const scroll = window.scrollY;
      const topOf = (element: Element) => element.getBoundingClientRect().top + scroll;
      width = frame.offsetWidth;
      height = frame.offsetHeight;
      screen = window.innerHeight;
      top = topOf(wrapper!);
      bottom = top + wrapper!.offsetHeight;
      signWidth = sign.offsetWidth;
      sectionTops = sections.map(topOf);
      /* Sur téléphone, on lit une mission dès son titre, pas à son milieu */
      stepCenters = steps.map((step) =>
        topOf(step) + (narrowQuery.matches ? screen * 0.18 : step.offsetHeight / 2));
      const plateWidth = Math.max(width, (height * 3344) / 1882);
      gsap.set(plates, { width: plateWidth });
    }

    /** Les chiffres viennent du fond du couloir, passent, et sortent du champ. */
    function placeFigures(isNarrow: boolean) {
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
        const scale = passed < 0 ? 1 / (1 - passed * 2.4) : 1 + passed * 1.5;
        const opacity = isStill
          ? Number(Math.round(voyage.step) === index || (index === 0 && voyage.step < 0))
          : smooth(-0.85, -0.3, passed) * (1 - smooth(0.3, 0.62, passed));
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

    function report(scroll: number) {
      const isNarrow = narrowQuery.matches;
      const place = placeFrom(sectionTops.slice(1).map((value) => value - scroll), screen);
      voyage.place = isStill ? Math.round(place) : place;
      voyage.step = pauseAt(stepFrom(stepCenters, scroll + screen * (isNarrow ? 0.62 : 0.55)));
      voyage.isCovering = scroll >= top - 1 && scroll < bottom;
      voyage.approach = clamp((scroll - top) / (screen * SETTLE));
      wrapper!.toggleAttribute("data-covering", voyage.isCovering);

      rects = layoutStrip({
        width, height,
        focus: shots.map(({ focus }) => (isNarrow ? focus.narrow : focus.wide)),
        place: voyage.place,
        depth: isStill || steps.length < 2 ? 0 : clamp(voyage.step / (steps.length - 1)),
        isNarrow,
      });
      rects.forEach((rect, index) => {
        const isVisible = rect.x < width && rect.x + rect.width > 0;
        gsap.set(plates[index], {
          x: rect.x, y: rect.y, scale: rect.width / plates[index].offsetWidth || 1,
          autoAlpha: isVisible ? 1 : 0,
        });
      });
      placeFigures(isNarrow);
      /* L'enseigne traverse l'écran avec le mur qui sépare le couloir de l'atelier */
      const passing = clamp(voyage.place - CORRIDOR);
      const signX = width - (width + signWidth) * passing;
      gsap.set(sign, { x: signX, autoAlpha: passing > 0 && passing < 1 ? 1 : 0 });
      if (projector) {
        const hidden = isStill ? 0 : 100 - smooth(1.8, 1.995, voyage.place) * 100;
        gsap.set(projector, { clipPath: `inset(0% 0% ${hidden}% 0%)` });
      }
    }

    measure();
    report(window.scrollY);
    const trigger = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => report(self.scroll()),
      onRefresh: (self) => {
        measure();
        report(self.scroll());
      },
    });

    const context = gsap.context(() => {
      if (!isStill) dropTextOnArrival(wrapper);
    }, wrapper);

    /* ── Scène WebGL : demandée quand le trajet approche ── */
    let isAlive = true;
    let scene: { destroy: () => void } | null = null;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const fallBack = () => {
        scene?.destroy();
        scene = null;
      };
      import("../scene/voyage")
        .then(({ createVoyageScene }) => createVoyageScene({
          slot: wrapper.querySelector<HTMLElement>("[data-voyage-slot]")!,
          images: plates.map((plate) => plate.querySelector("img")!),
          maskSrcs: shots.map(({ mask }) => mask),
          readRects: () => rects,
          onFailure: fallBack,
        }))
        .then((created) => {
          if (isAlive) scene = created;
          else created?.destroy();
        })
        /* Sans WebGL2 ou réseau coupé : les images de la bande suffisent */
        .catch(fallBack);
    }, { rootMargin: "60% 0px" });
    if (!isStill && !connection?.saveData) observer.observe(wrapper);

    return () => {
      isAlive = false;
      observer.disconnect();
      trigger.kill();
      context.revert();
      scene?.destroy();
      Object.assign(voyage, { place: 0, step: -1, approach: 0, isCovering: false });
    };
  }, [shots]);

  return wrapperRef;
}
