import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";

/* Le verbe du site : tomber, puis tenir.
   Une chute qui accélère puis s'arrête net, sans aucun rebond.
   Équivalent CSS : --chute dans app/styles/system.css (à garder synchrones). */
export const FALL = "chute";
/* Réponse à une action du visiteur : immédiate, puis amortie. */
export const ANSWER = "power3.out";

let isRegistered = false;

export function registerEasing() {
  if (isRegistered) return;
  gsap.registerPlugin(CustomEase);
  CustomEase.create(FALL, "M0,0 C0.55,0 0.1,1 1,1");
  isRegistered = true;
}
