"use client";

import { gsap } from "gsap";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, type MouseEvent } from "react";
import { registerPlugins } from "../engine/clock";
import { dropText } from "../engine/fall";
import { journey } from "../engine/journey";

/** La page 404 : la ville du hero, sans courant. Une lampe suit le curseur ;
 *  rentrer à l'accueil rallume tout. */
export function useBlackout() {
  const sceneRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  /* « is-lit » efface le titre au profit de sa version en métal. L'accueil a le
     même titre mais pas encore sa scène : il faut le lui rendre avant le premier
     affichage, donc au moment du remplacement et non juste après. */
  useLayoutEffect(() => () => document.documentElement.classList.remove("is-live", "is-lit"), []);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    registerPlugins();
    Object.assign(journey, { exposure: 0, rain: 1, torch: 1 });
    const context = gsap.context(() => dropText(scene), scene);
    const page = document.documentElement;
    let isAlive = true;
    let stage: { destroy: () => void } | null = null;
    const fallBack = () => {
      stage?.destroy();
      stage = null;
      page.classList.remove("is-live", "is-lit");
    };

    import("../scene/stage")
      .then(({ createStage }) => createStage({
        slot: scene.querySelector<HTMLElement>("[data-scene-slot]")!,
        image: scene.querySelector<HTMLImageElement>(".hero__plate img")!,
        name: scene.querySelector<HTMLElement>("[data-blackout-code]")!,
        reliefSrc: "/depth/hero-relief.png",
        figureSrc: "/depth/hero-figure.webp",
        onFailure: fallBack,
      }))
      .then((created) => {
        if (!isAlive) created?.destroy();
        else if (created) {
          stage = created;
          page.classList.add("is-live", "is-lit");
        }
      })
      /* Sans WebGL2 : l'image assombrie est déjà là */
      .catch(fallBack);

    return () => {
      isAlive = false;
      context.revert();
      gsap.killTweensOf(journey);
      fallBack();
      Object.assign(journey, { exposure: 1, rain: 0, torch: 0, flash: 0 });
    };
  }, []);

  /** Le courant revient, puis on rentre. */
  function relight(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!document.documentElement.classList.contains("is-live")) return;
    event.preventDefault();
    sceneRef.current?.setAttribute("data-relit", "");
    gsap.timeline({ onComplete: () => router.push("/") })
      .to(journey, { exposure: 1, duration: 1.3, ease: "power1.in" }, 0)
      .fromTo(journey, { flash: 0.55 }, { flash: 0, duration: 0.9, ease: "power2.out" }, 0)
      .to(journey, { torch: 0, duration: 0.9, ease: "none" }, 0.4);
  }

  return { sceneRef, relight };
}
