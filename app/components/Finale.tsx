"use client";

import type { ReactNode } from "react";
import type { RideShot } from "../engine/ride";
import { useFinale } from "../hooks/useFinale";
import { RideFrame } from "./RideFrame";

/* ============================================================
   Le dernier trajet : objectifs, contact, pied de page.
   Il reprend la rue des centres d'intérêt, ressort sur la passerelle où
   attend la silhouette du hero, et finit sur le toit de l'antenne.
   ============================================================ */

const SHOTS: readonly RideShot[] = [
  /* Même cadrage que la dernière image de Passage.tsx */
  { src: "/backgrounds/interests.jpg", mask: "/depth/interests-mask.webp", focus: { wide: 0.8, narrow: 0.82 } },
  { src: "/backgrounds/goals.jpg", mask: "/depth/goals-mask.webp", focus: { wide: 0.3, narrow: 0.12 } },
  { src: "/backgrounds/contact.jpg", mask: "/depth/contact-mask.webp", focus: { wide: 0.4, narrow: 1 }, overlap: 0.3 },
];

export function Finale({ children }: { children: ReactNode }) {
  const wrapperRef = useFinale(SHOTS);

  return (
    <div ref={wrapperRef} className="voyage relayed finale">
      <RideFrame shots={SHOTS} />
      {children}
    </div>
  );
}
