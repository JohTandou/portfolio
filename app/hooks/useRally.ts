"use client";

import { gsap } from "gsap";
import { useCallback, useEffect, useRef, useState } from "react";
import { reflexVerdict } from "../engine/reflex";

/* ============================================================
   L'échange : la balle part sans prévenir, on la renvoie, et le temps de
   réaction s'affiche. C'est une vraie mesure, en millisecondes.
   ============================================================ */

export type RallyPhase = "idle" | "waiting" | "flying" | "returned" | "missed" | "fault";

/** Durée du vol avant que la balle ne sorte du cadre. */
const FLIGHT = 1.15;

/* Repère du dessin : 300 × 400, sol à 352. La balle arrive par la gauche. */
const PATH = { from: 24, to: 276, floor: 352, peak: 250 };

function placeBall(ball: SVGElement | null, t: number) {
  /* Un rebond au deux tiers du terrain */
  const bounce = 0.62;
  const height = t < bounce
    ? 1 - Math.pow(t / bounce, 2)
    : 0.42 * (1 - Math.pow(((t - bounce) / (1 - bounce)) * 2 - 1, 2));
  const x = PATH.from + (PATH.to - PATH.from) * t;
  gsap.set(ball, { attr: { transform: `translate(${x} ${PATH.floor - height * PATH.peak})` } });
}

export function useRally() {
  const ballRef = useRef<SVGGElement>(null);
  const [phase, setPhase] = useState<RallyPhase>("idle");
  const [latency, setLatency] = useState(0);
  const phaseRef = useRef<RallyPhase>("idle");
  const servedAt = useRef(0);
  const motion = useRef<gsap.core.Animation | null>(null);

  const enter = useCallback((next: RallyPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const fly = useCallback((duration: number, onComplete?: () => void) => {
    const flight = { t: 0 };
    motion.current?.kill();
    motion.current = gsap.to(flight, {
      t: 1, duration, ease: "none", onUpdate: () => placeBall(ballRef.current, flight.t), onComplete,
    });
  }, []);

  const serve = useCallback(() => {
    enter("waiting");
    motion.current?.kill();
    motion.current = gsap.delayedCall(gsap.utils.random(0.8, 2.4), () => {
      enter("flying");
      servedAt.current = performance.now();
      fly(FLIGHT, () => enter("missed"));
    });
  }, [enter, fly]);

  /** Un seul geste pour tout : servir, renvoyer, recommencer. */
  const play = useCallback(() => {
    if (phaseRef.current === "waiting") {
      motion.current?.kill();
      enter("fault");
    } else if (phaseRef.current === "flying") {
      motion.current?.kill();
      setLatency(Math.round(performance.now() - servedAt.current));
      enter("returned");
    } else serve();
  }, [enter, serve]);

  useEffect(() => {
    placeBall(ballRef.current, 0.34);
    return () => { motion.current?.kill(); };
  }, []);

  const message = {
    idle: "La balle part sans prévenir. Renvoyez-la dès que vous la voyez.",
    waiting: "Attendez la balle…",
    flying: "Maintenant !",
    returned: reflexVerdict(latency),
    missed: "Balle passée. On la rejoue ?",
    fault: "Trop tôt : la balle n’était pas encore partie.",
  }[phase];
  const action = phase === "waiting" || phase === "flying" ? "Renvoyer" : phase === "idle" ? "Lancer une balle" : "Rejouer";

  return { ballRef, phase, latency, message, action, play };
}
