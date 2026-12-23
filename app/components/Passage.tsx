"use client";

import type { ReactNode } from "react";
import type { RideShot } from "../engine/ride";
import { usePassage } from "../hooks/usePassage";
import { RideFrame } from "./RideFrame";

/* ============================================================
   Le second trajet : équipe, outils, langues, intérêts.
   Il prend le relais du premier sur la même image, au pixel près : la
   caméra quitte l'atelier sans que la page ait changé de cadre.
   ============================================================ */

const SHOTS: readonly RideShot[] = [
  /* Même cadrage que la dernière image de Voyage.tsx */
  { src: "/backgrounds/achievements.jpg", mask: "/depth/missions-mask.webp", focus: { wide: 0.6, narrow: 0.86 } },
  { src: "/backgrounds/soft-skills.jpg", mask: "/depth/team-mask.webp", focus: { wide: 0.7, narrow: 0.06 } },
  { src: "/backgrounds/technical-skills.jpg", mask: "/depth/tools-mask.webp", focus: { wide: 0.6, narrow: 0.84 }, overlap: 0.22 },
  { src: "/backgrounds/languages.jpg", mask: "/depth/languages-mask.webp", focus: { wide: 0.3, narrow: 0.2 } },
  { src: "/backgrounds/interests.jpg", mask: "/depth/interests-mask.webp", focus: { wide: 0.8, narrow: 0.82 }, overlap: 0.22 },
];

export function Passage({ children }: { children: ReactNode }) {
  const wrapperRef = usePassage(SHOTS);

  return (
    <div ref={wrapperRef} className="voyage relayed passage">
      <RideFrame shots={SHOTS} />
      {children}
    </div>
  );
}
