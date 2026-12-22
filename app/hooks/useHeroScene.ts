"use client";

import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";
import { useEffect, useRef, useState } from "react";
import type { HeroMode } from "../components/ChargeControl";
import { registerPlugins } from "../engine/clock";
import { FALL } from "../engine/easing";
import { ignite, IGNITION_CLASS, rememberVisit } from "../engine/ignition";
import { journey, PAN_SPEED } from "../engine/journey";
import type { Stage } from "../scene/stage";

const RELIEF_SRC = "/depth/hero-relief.png";
const FIGURE_SRC = "/depth/hero-figure.webp";
/** Le travelling latéral est réservé aux écrans larges, comme la mise en page. */
const WIDE = "(min-width: 900px) and (min-aspect-ratio: 1/1) and (prefers-reduced-motion: no-preference)";

function shouldStayStill(): boolean {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches || Boolean(connection?.saveData);
}

/** Les textes abrités tombent en place, ligne par ligne, puis tiennent. */
function dropText(root: HTMLElement) {
  root.querySelectorAll<HTMLElement>("[data-fall]").forEach((element, index) => {
    const delay = index * 0.07;
    if (element.dataset.fall === "block") {
      gsap.from(element, {
        clipPath: "inset(0% 0% 100% 0%)", y: -18, duration: 0.8, delay, ease: FALL, clearProps: "all",
      });
      return;
    }
    SplitText.create(element, {
      type: "lines",
      mask: "lines",
      autoSplit: true,
      onSplit(split) {
        return gsap.from(split.lines, {
          yPercent: -105, duration: 0.9, delay, stagger: 0.07, ease: FALL,
          onComplete: () => split.revert(),
        });
      },
    });
  });
}

/** Branche l'allumage, la scène WebGL et le travelling de sortie du hero. */
export function useHeroScene() {
  const sectionRef = useRef<HTMLElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const [mode, setMode] = useState<HeroMode>("static");

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const page = document.documentElement;
    const isFirstVisit = page.classList.contains(IGNITION_CLASS);

    if (shouldStayStill()) {
      page.classList.remove(IGNITION_CLASS);
      setMode("failed");
      return;
    }

    registerPlugins();
    gsap.registerPlugin(SplitText);
    const slot = section.querySelector<HTMLElement>("[data-scene-slot]")!;
    const image = section.querySelector<HTMLImageElement>(".hero__plate img")!;
    const name = section.querySelector<HTMLElement>("h1")!;

    let isAlive = true;
    let stage: Stage | null = null;
    let hasIgnited = !isFirstVisit;
    let stopIgnition: (() => void) | undefined;

    const context = gsap.context(() => {}, section);
    const startRain = () => gsap.to(journey, { rain: 1, duration: 1.8, ease: "power2.in" });

    const fallBack = () => {
      stage?.destroy();
      stage = null;
      page.classList.remove("is-live", "is-lit");
      if (isAlive) setMode("failed");
    };

    const sceneReady = import("../scene/stage")
      .then(({ createStage }) => createStage({
        slot, image, name, reliefSrc: RELIEF_SRC, figureSrc: FIGURE_SRC, onFailure: fallBack,
      }))
      .then((created) => {
        if (!isAlive) {
          created?.destroy();
          return;
        }
        if (!created) throw new Error("WebGL2 indisponible");
        stage = created;
        page.classList.add("is-live");
        /* Le <h1> s'efface derrière sa version en métal, posée au même endroit */
        const light = () => page.classList.add("is-lit");
        if (!hasIgnited) { light(); return; }
        gsap.fromTo(slot, { opacity: 0 }, { opacity: 1, duration: 0.9, ease: "none", onComplete: light });
        startRain();
        setMode("live");
      })
      /* Pas de WebGL2 ou réseau coupé : l'image d'origine est déjà affichée */
      .catch(fallBack);

    if (isFirstVisit) {
      setMode("igniting");
      stopIgnition = ignite({
        tasks: [document.fonts?.ready ?? Promise.resolve(), sceneReady],
        onTextCue: () => {
          page.classList.remove(IGNITION_CLASS);
          context.add(() => dropText(section));
        },
        onProgress: (percent) => {
          if (progressRef.current) progressRef.current.textContent = String(percent);
        },
        onDone: () => {
          hasIgnited = true;
          if (!stage) return;
          startRain();
          setMode("live");
        },
      });
    } else {
      rememberVisit();
    }

    /* Sortie : la caméra file vers la droite, jusqu'au mur sombre */
    const media = gsap.matchMedia();
    media.add(WIDE, () => {
      const nameShift = () => -PAN_SPEED.name * section.offsetWidth;
      /* Largeur de l'image en object-fit: cover, comme la calcule la scène */
      const cityShift = () => {
        const plateWidth = Math.max(slot.offsetWidth, slot.offsetHeight * (image.naturalWidth / image.naturalHeight || 16 / 9));
        return -PAN_SPEED.city * plateWidth;
      };
      gsap.timeline({
        defaults: { ease: "sine.inOut", duration: 1 },
        scrollTrigger: {
          trigger: section, start: "top top", end: "bottom bottom", scrub: true, invalidateOnRefresh: true,
        },
      })
        .to(journey, { pan: 1 }, 0)
        .to(section.querySelectorAll("[data-plane='name']"), { x: nameShift }, 0)
        .to(section.querySelectorAll("[data-plane='figure']"), { x: cityShift }, 0)
        /* Les textes compensent la course du nom pour rester solidaires de la
           silhouette : sinon elle passerait devant eux pendant la lecture. */
        .to(section.querySelectorAll(".hero__shelter"), { x: () => cityShift() - nameShift() }, 0)
        /* Ils ont quitté la scène avant que le lieu suivant n'arrive sur eux */
        .to(section.querySelectorAll(".hero__shelter"), { autoAlpha: 0, duration: 0.2, ease: "none" }, 0.06);
      return () => { journey.pan = 0; };
    });

    return () => {
      isAlive = false;
      stopIgnition?.();
      media.revert();
      context.revert();
      stage?.destroy();
      page.classList.remove("is-live", "is-lit");
      gsap.killTweensOf(journey);
      Object.assign(journey, { exposure: 1, rain: 0, charge: 0, hold: 0, surge: 0, pan: 0, flash: 0 });
    };
  }, []);

  return { sectionRef, progressRef, mode };
}
