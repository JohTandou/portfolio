import { gsap } from "gsap";
import { FALL } from "./easing";
import { finale } from "./journey";

/* ============================================================
   L'antenne du contact : chaque champ obligatoire valide allume un étage
   et agrandit l'abri. L'envoi l'étend à toute la ville, et la pluie cesse.
   ============================================================ */

/** Champs obligatoires, du socle vers le haut. */
export const TIERS = ["nom", "email", "sujet", "message"] as const;
export type Tier = (typeof TIERS)[number];

/** Rayon de l'abri selon le nombre d'étages allumés, en hauteurs d'image. */
const REACH = [0, 0.19, 0.28, 0.37, 0.47];
/** Assez grand pour couvrir toute l'image : plus une goutte ne tombe. */
const WHOLE_CITY = 4;

export function lightTiers(valid: readonly boolean[]) {
  valid.forEach((isValid, index) => {
    gsap.to(finale.power, { [index]: isValid ? 1 : 0, duration: 0.7, ease: FALL, overwrite: "auto" });
  });
  gsap.to(finale, { reach: REACH[valid.filter(Boolean).length], duration: 1, ease: FALL, overwrite: "auto" });
}

/** Le faisceau part, l'abri s'étend : la pluie s'arrête sur toute la ville. */
export function transmit() {
  gsap.timeline()
    .to(finale, { beam: 1, duration: 2.4, ease: "none", overwrite: "auto" }, 0)
    .to(finale, { reach: WHOLE_CITY, duration: 1.7, ease: "power2.in", overwrite: "auto" }, 0.35);
}

export function resetBeacon() {
  gsap.killTweensOf([finale, finale.power]);
  finale.power = [0, 0, 0, 0];
  Object.assign(finale, { reach: 0, beam: 0 });
}

/** Nouveau message : la pluie reprend, l'antenne attend. */
export function rearm() {
  gsap.to(finale, { beam: 0, reach: 0, duration: 1.4, ease: FALL, overwrite: "auto" });
  lightTiers(TIERS.map(() => false));
}
