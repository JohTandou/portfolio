"use client";

import { gsap } from "gsap";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { holdScroll } from "../engine/clock";
import { ANSWER, FALL } from "../engine/easing";
import { PLACES } from "../lib/places";
import { TravelLink } from "./TravelLink";

/* ============================================================
   Le plan : les dix images bout à bout, telles qu'elles se suivent
   sur la page. Leurs murs sombres se fondent deux à deux.
   <dialog> natif : focus piégé, Échap et arrière-plan inerte offerts.
   ============================================================ */

interface PlanDialogProps {
  isOpen: boolean;
  currentIndex: number;
  onClose: () => void;
}

/** Point du cadre à centrer : la ville, à l'opposé du mur. Les cadres sont plus
 *  étroits que les images, pour montrer deux ou trois villes à la fois. */
const CITY_FOCUS = { right: 0.44, left: 0.56 };

const prefersStillness = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function PlanDialog({ isOpen, currentIndex, onClose }: PlanDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const [aimedIndex, setAimedIndex] = useState(currentIndex);
  /* Les images ne sont demandées qu'à la première ouverture */
  const [hasOpened, setHasOpened] = useState(false);

  useEffect(() => {
    if (isOpen) setHasOpened(true);
  }, [isOpen]);

  /* Ouverture : le plan tombe du haut de l'écran */
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !isOpen || !hasOpened) return;
    dialog.showModal();
    holdScroll(true);
    setAimedIndex(Math.max(currentIndex, 0));
    if (prefersStillness()) return;
    const entrance = gsap.timeline()
      .fromTo(dialog, { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.7, ease: FALL })
      .from(dialog.querySelectorAll("[data-plan-item]"), {
        y: -36, opacity: 0, duration: 0.5, stagger: 0.035, ease: FALL, clearProps: "all",
      }, 0.28);
    return () => { entrance.progress(1).kill(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- le lieu courant ne compte qu'à l'ouverture
  }, [isOpen, hasOpened]);

  /* Cadrage : la bande glisse jusqu'au lieu visé */
  useEffect(() => {
    const strip = stripRef.current;
    const frame = strip?.children[aimedIndex] as HTMLElement | undefined;
    if (!isOpen || !strip || !frame || !frame.offsetWidth) return;
    const focus = frame.offsetLeft + frame.offsetWidth * CITY_FOCUS[PLACES[aimedIndex].wall];
    const furthest = strip.scrollWidth - window.innerWidth;
    const x = -Math.min(Math.max(focus - window.innerWidth / 2, 0), furthest);
    if (prefersStillness()) gsap.set(strip, { x });
    else gsap.to(strip, { x, duration: 0.9, ease: ANSWER, overwrite: true });
  }, [aimedIndex, isOpen, hasOpened]);

  function close() {
    const dialog = dialogRef.current;
    if (!dialog?.open) return;
    const finish = () => {
      dialog.close();
      gsap.set(dialog, { clearProps: "clipPath" });
      holdScroll(false);
      onClose();
    };
    if (prefersStillness()) finish();
    /* Fermeture : l'eau s'écoule par le bas */
    else gsap.to(dialog, { clipPath: "inset(100% 0% 0% 0%)", duration: 0.45, ease: FALL, onComplete: finish });
  }

  /* Vers un lieu : on ferme sans attendre, le trajet sert de transition */
  function leaveFor() {
    dialogRef.current?.close();
    holdScroll(false);
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className="plan"
      aria-labelledby="plan-title"
      data-lenis-prevent=""
      onCancel={(event) => { event.preventDefault(); close(); }}
    >
      {hasOpened && (
        <>
          <div className="plan__head">
            <h2 id="plan-title" className="plan__title">Où voulez-vous aller&nbsp;?</h2>
            <button type="button" className="nav__action" onClick={close}>
              <span>Fermer</span>
            </button>
          </div>

          <div className="plan__window" aria-hidden="true">
            <div ref={stripRef} className="plan__strip">
              {PLACES.map((place, index) => (
                <div key={place.id} className="plan__frame" data-wall={place.wall} data-aimed={index === aimedIndex}>
                  <Image src={place.image} alt="" fill sizes="(max-width: 899px) 1px, 60vw" quality={70} />
                </div>
              ))}
            </div>
          </div>

          <nav aria-label="Plan du site">
            <ol className="plan__list">
              {PLACES.map((place, index) => (
                <li key={place.id} data-plan-item="">
                  <TravelLink
                    to={place.id}
                    className="plan__place"
                    aria-current={index === currentIndex ? "location" : undefined}
                    onTravel={leaveFor}
                    onPointerEnter={() => setAimedIndex(index)}
                    onFocus={() => setAimedIndex(index)}
                  >
                    <span className="plan__band" aria-hidden="true">
                      <Image src={place.image} alt="" fill sizes="(max-width: 899px) 100vw, 1px" quality={60} />
                    </span>
                    <span className="plan__name">{place.name}</span>
                    <span className="plan__hint">{place.hint}</span>
                  </TravelLink>
                </li>
              ))}
            </ol>
          </nav>
        </>
      )}
    </dialog>
  );
}
