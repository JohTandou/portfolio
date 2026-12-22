"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import type { RideShot } from "../engine/ride";
import { useVoyage } from "../hooks/useVoyage";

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
      <div className="voyage__frame" aria-hidden="true">
        {SHOTS.map(({ src }) => (
          <div key={src} className="voyage__plate" data-plate="">
            <Image src={src} alt="" fill sizes="(max-width: 899px) 150vw, max(100vw, 178vh)" quality={75} />
          </div>
        ))}
        <div className="voyage__slot" data-voyage-slot="" />
        <span className="voyage__sign" data-sign="">Six projets</span>
        <div className="voyage__veil" />
      </div>
      {children}
    </div>
  );
}
