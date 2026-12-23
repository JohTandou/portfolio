"use client";

import type { ReactNode } from "react";
import type { RideShot } from "../engine/ride";
import { useVoyage } from "../hooks/useVoyage";
import { RideFrame } from "./RideFrame";

/* ============================================================
   Le trajet : un seul cadre collant pour identité, expérience et
   missions. On défile vers le bas, la caméra file sur le côté.
   Chaque image reste une vraie image ; la scène WebGL la recouvre.
   ============================================================ */

const SHOTS: readonly RideShot[] = [
  { src: "/backgrounds/about.jpg", mask: "/depth/about-mask.webp", focus: { wide: 0.35, narrow: 0.62 } },
  { src: "/backgrounds/professional-experience.jpg", mask: "/depth/experience-mask.webp", focus: { wide: 0.4, narrow: 0.32 } },
  { src: "/backgrounds/achievements.jpg", mask: "/depth/missions-mask.webp", focus: { wide: 0.6, narrow: 0.86 } },
];

export function Voyage({ children }: { children: ReactNode }) {
  const wrapperRef = useVoyage(SHOTS);

  return (
    <div ref={wrapperRef} className="voyage">
      <RideFrame shots={SHOTS}>
        <span className="voyage__sign" data-sign="">Six projets</span>
      </RideFrame>
      {children}
    </div>
  );
}
