"use client";

import { gsap } from "gsap";
import { useEffect, useRef, useState } from "react";
import { onTick } from "../engine/clock";
import { ANSWER } from "../engine/easing";
import { journey } from "../engine/journey";

/* ============================================================
   Le moment signature : « Monter la charge ».
   Le visiteur fait lui-même le test de charge du site. Les chiffres
   affichés sont ceux que la scène dessine et mesure à cet instant.
   ============================================================ */

export type HeroMode = "static" | "igniting" | "live" | "failed";

const REFRESH_S = 0.2;
const PREVIEW = 0.18;
/** « Passer l'allumage » et « Monter la charge » partagent la même place : un
 *  clic tardif sur le premier ne doit pas déclencher le second. */
const HANDOVER_MS = 700;
/** En dessous, c'est souvent la batterie qui bride le navigateur, pas la scène. */
const FULL_RATE = 50;
/** Ce que le hero démontre, dit en clair : avant, l'idée ; après, le fait réel. */
const PROMISE = "Déclenchez le déluge : ce que je construis reste au sec.";
const PROOF = "Tests de charge et de robustesse en conditions dégradées, déjà menés chez Hardis.";
const count = new Intl.NumberFormat("fr-FR");

interface ChargeControlProps {
  mode: HeroMode;
  /** Pourcentage d'allumage, écrit directement par l'animation. */
  progressRef: React.RefObject<HTMLSpanElement | null>;
}

export function ChargeControl({ mode, progressRef }: ChargeControlProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  /** Au sommet, la pluie est retenue en plein vol jusqu'au prochain clic. */
  const [isHeld, setIsHeld] = useState(false);
  const sequenceRef = useRef<gsap.core.Timeline | null>(null);
  const readoutRef = useRef<HTMLSpanElement>(null);
  const readyAtRef = useRef(0);
  const gaugeRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (mode !== "live") return;
    let lastWrite = 0;
    return onTick((time) => {
      if (gaugeRef.current) gaugeRef.current.style.transform = `scaleX(${journey.charge})`;
      if (!readoutRef.current || time - lastWrite < REFRESH_S) return;
      lastWrite = time;
      const { drops, fps } = journey.measured;
      readoutRef.current.textContent = `${count.format(drops)} gouttes${fps >= FULL_RATE ? `, ${fps} images/s` : ""}`;
    });
  }, [mode]);

  useEffect(() => {
    if (mode !== "igniting") return;
    return () => { readyAtRef.current = performance.now() + HANDOVER_MS; };
  }, [mode]);

  /* La charge ne survit pas à la scène */
  useEffect(() => () => {
    sequenceRef.current?.kill();
    gsap.killTweensOf(journey);
    Object.assign(journey, { charge: 0, flash: 0, hold: 0, surge: 0 });
  }, []);

  /** Arrête la séquence entière : ses rappels survivraient à la seule coupure
   *  de ses animations, et un clic rapide laisserait le bouton sur « Relâcher ». */
  function stopSequence() {
    sequenceRef.current?.kill();
    gsap.killTweensOf(journey, "charge,flash,hold,surge");
  }

  /** Tomber : la pluie monte trois secondes, l'éclair la fige en plein vol. */
  function raise() {
    if (performance.now() < readyAtRef.current) return;
    setIsLoaded(true);
    stopSequence();
    sequenceRef.current = gsap.timeline()
      .to(journey, { charge: 1, duration: 3, ease: "power1.in" })
      .call(() => setIsHeld(true))
      /* Un seul éclair, au sommet : sous le seuil des trois par seconde */
      .fromTo(journey, { flash: 1 }, { flash: 0, duration: 1.4, ease: "power2.out", immediateRender: false })
      .to(journey, { hold: 1, duration: 0.7, ease: "power3.out" }, "<");
  }

  /** Puis lâcher : tout retombe d'un coup, et le calme revient. */
  function release() {
    setIsLoaded(false);
    setIsHeld(false);
    stopSequence();
    const wasHeld = journey.hold > 0.5;
    sequenceRef.current = gsap.timeline()
      .to(journey, { hold: 0, duration: wasHeld ? 0.3 : 0.1, ease: "power2.in" })
      .fromTo(journey, { surge: wasHeld ? 1.3 : 0 }, { surge: 0, duration: 1.4, ease: "power2.out", immediateRender: false }, "<0.1")
      .to(journey, { charge: 0, duration: 1.8, ease: "power2.inOut" }, wasHeld ? 0.9 : 0);
  }

  /** Au survol, la pluie forcit déjà : le geste annonce ce que fera le clic. */
  function previewCharge(isAimed: boolean) {
    if (mode !== "live" || isLoaded) return;
    gsap.to(journey, { charge: isAimed ? PREVIEW : 0, duration: isAimed ? 0.8 : 1.2, ease: ANSWER, overwrite: "auto" });
  }

  const isIgniting = mode === "igniting";

  return (
    <div className="charge" data-mode={mode}>
      {mode === "live" || isIgniting ? (
        <>
          <button
            type="button"
            className="charge__button"
            onClick={isIgniting ? undefined : isLoaded ? release : raise}
            onPointerEnter={(event) => event.pointerType === "mouse" && previewCharge(true)}
            onPointerLeave={(event) => event.pointerType === "mouse" && previewCharge(false)}
            onFocus={(event) => event.currentTarget.matches(":focus-visible") && previewCharge(true)}
            onBlur={() => previewCharge(false)}
            aria-pressed={isIgniting ? undefined : isLoaded}
          >
            {isIgniting ? "Passer l’allumage" : isHeld ? "Relâcher la pluie" : isLoaded ? "Revenir au calme" : "Monter la charge"}
            <span ref={gaugeRef} className="charge__gauge" aria-hidden="true" />
          </button>
          <p className="charge__readout">
            {isIgniting ? (
              <span key="ignition" className="font-terminal charge__ignition">
                Courant <span ref={progressRef}>0</span> %
              </span>
            ) : (
              <span key="measure" ref={readoutRef}>Pluie en approche</span>
            )}
          </p>
          <p className="charge__note" aria-live="polite">
            <span key={String(isLoaded)}>{isLoaded ? PROOF : PROMISE}</span>
          </p>
        </>
      ) : (
        <p className="charge__proof">{PROOF}</p>
      )}
    </div>
  );
}
