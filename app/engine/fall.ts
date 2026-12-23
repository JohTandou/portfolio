import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { registerPlugins } from "./clock";
import { FALL } from "./easing";

/* Tomber, puis tenir : l'entrée de tous les textes du site.
   data-fall="lines" : ligne par ligne, sous masque.
   data-fall="block" : le bloc entier, découvert du haut vers le bas. */

function drop(element: HTMLElement, delay: number) {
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
}

export function dropText(root: HTMLElement) {
  gsap.registerPlugin(SplitText);
  root.querySelectorAll<HTMLElement>("[data-fall]").forEach((element, index) => drop(element, index * 0.07));
}

/** Même chute, au moment où chaque texte entre dans l'écran. */
export function dropTextOnArrival(root: HTMLElement) {
  registerPlugins();
  gsap.registerPlugin(SplitText);
  const enter = (elements: Element[]) =>
    elements.forEach((element, index) => drop(element as HTMLElement, index * 0.07));
  ScrollTrigger.batch(root.querySelectorAll<HTMLElement>("[data-fall]:not([data-late])"), {
    start: "top 88%", once: true, onEnter: enter,
  });
  /* data-late : posé sur un mur qui n'arrive qu'à la fin du trajet latéral */
  const isNarrow = window.matchMedia("(max-width: 899px), (max-aspect-ratio: 1/1)").matches;
  const late = root.querySelectorAll<HTMLElement>("[data-late]");
  if (!late.length) return;
  if (isNarrow) {
    ScrollTrigger.batch(late, { start: "top 88%", once: true, onEnter: enter });
    return;
  }
  gsap.set(late, { autoAlpha: 0 });
  ScrollTrigger.batch(late, {
    start: "top 56%",
    once: true,
    onEnter(elements) {
      gsap.set(elements, { autoAlpha: 1 });
      enter(elements);
    },
  });
}
