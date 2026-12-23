"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { watchPosition } from "../engine/position";
import { useAudioPlayer } from "../hooks/useAudioPlayer";
import { PLACES } from "../lib/places";
import { PlanDialog } from "./PlanDialog";
import { TravelLink } from "./TravelLink";

/* ============================================================
   Navigation : où je suis, où je peux aller, comment écrire à Joh.
   Ordinateur : une ligne en haut, dix graduations cliquables.
   Téléphone : l'identité en haut, les actions sous le pouce.
   ============================================================ */

/** Sur la page 404, la barre dit la vérité : on n'est nulle part. */
const OFF_PLAN = { id: "hors-plan", name: "Hors du plan" };

export function Navigation() {
  const { isActive: isAudioActive, toggle: toggleAudio } = useAudioPlayer();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [aimedIndex, setAimedIndex] = useState<number | null>(null);
  const [isPlanOpen, setIsPlanOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const markerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    return watchPosition((position, needsShelter) => {
      /* Écriture directe : la position change à chaque image, React n'a pas à suivre */
      if (markerRef.current) {
        markerRef.current.style.visibility = position < 0 ? "hidden" : "";
        markerRef.current.style.transform = `translateX(${(position / PLACES.length) * 100}%)`;
      }
      headerRef.current?.toggleAttribute("data-sheltered", needsShelter);
      /* Sur place, le formulaire a son propre bouton : celui de la barre s'efface */
      headerRef.current?.toggleAttribute("data-arrived", position >= PLACES.length - 1);
      setCurrentIndex(Math.floor(position));
    });
  }, []);

  const closePlan = useCallback(() => setIsPlanOpen(false), []);
  const shownPlace = PLACES[aimedIndex ?? currentIndex] ?? OFF_PLAN;

  return (
    <>
      <header ref={headerRef} className="nav">
        <TravelLink to="hero" className="nav__brand" aria-label="Joh Tandou, retour à l’accueil">
          <Image src="/logo.png" alt="Joh Tandou" width={1133} height={150} sizes="160px" priority />
        </TravelLink>

        <button
          type="button"
          className="nav__action nav__sound"
          onClick={toggleAudio}
          aria-label={
            isAudioActive
              ? "Couper le son : musique d’ambiance"
              : "Activer le son : musique d’ambiance"
          }
        >
          {isAudioActive && <span className="nav__bars" aria-hidden="true"><i /><i /><i /></span>}
          <span>{isAudioActive ? "Couper le son" : "Activer le son"}</span>
        </button>

        <div className="nav__dock">
          <nav className="nav__locator" aria-label="Sections">
            <span className="nav__place" data-aimed={aimedIndex !== null} aria-hidden="true">
              <span key={shownPlace.id}>{shownPlace.name}</span>
            </span>
            <ol className="nav__scale" onPointerLeave={() => setAimedIndex(null)}>
              {PLACES.map((place, index) => (
                <li key={place.id} data-wall={place.wall}>
                  <TravelLink
                    to={place.id}
                    className="nav__tick"
                    aria-label={place.name}
                    aria-current={index === currentIndex ? "location" : undefined}
                    onPointerEnter={() => setAimedIndex(index)}
                    onFocus={() => setAimedIndex(index)}
                    onBlur={() => setAimedIndex(null)}
                  />
                </li>
              ))}
              <li className="nav__marker" ref={markerRef as React.RefObject<never>} aria-hidden="true" />
            </ol>
          </nav>

          <button
            type="button"
            className="nav__action"
            aria-haspopup="dialog"
            aria-expanded={isPlanOpen}
            onClick={() => setIsPlanOpen(true)}
          >
            <span>Plan</span>
          </button>

          <TravelLink to="contact" className="button button--small">
            <span>Contacter</span>
          </TravelLink>
        </div>
      </header>

      <PlanDialog isOpen={isPlanOpen} currentIndex={currentIndex} onClose={closePlan} />
    </>
  );
}
