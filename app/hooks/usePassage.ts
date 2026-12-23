"use client";

import { useEffect, useRef } from "react";
import { passage } from "../engine/journey";
import { startRide, type RideShot } from "../engine/ride";
import { pauseAt, stepFrom } from "../engine/strip";

/** Le second trajet : la prise de parole en cours autour de la table. */
export function usePassage(shots: readonly RideShot[]) {
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const speeches = [...wrapper.querySelectorAll<HTMLElement>("[data-speech]")];
    let centers: number[] = [];
    const stopRide = startRide({
      wrapper,
      shots,
      state: passage,
      handsOver: true,
      onMeasure(_view, topOf) {
        centers = speeches.map((speech) => topOf(speech) + speech.offsetHeight / 2);
      },
      onReport({ scroll, screen, isNarrow }) {
        passage.speech = pauseAt(stepFrom(centers, scroll + screen * (isNarrow ? 0.68 : 0.5)));
        const speaking = Math.max(Math.round(passage.speech), 0);
        speeches.forEach((speech, index) => speech.toggleAttribute("data-speaking", index === speaking));
      },
      loadScene: (parts) => import("../scene/passage").then(({ createPassageScene }) => createPassageScene(parts)),
    });

    return () => {
      stopRide();
      passage.speech = -1;
    };
  }, [shots]);

  return wrapperRef;
}
