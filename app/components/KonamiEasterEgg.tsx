"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { holdScroll } from "../engine/clock";
import { useKonamiCode } from "../hooks/useKonamiCode";

/* ============================================================
   Code Konami : la ville passe en négatif pendant deux secondes, puis
   un terminal caché s'ouvre. <dialog> natif : focus et Échap offerts.
   ============================================================ */

type Breach = "idle" | "glitch" | "open";

export function KonamiEasterEgg() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [breach, setBreach] = useState<Breach>("idle");

  useKonamiCode(useCallback(() => {
    /* Une séquence tapée dans un calque ouvert ne passe pas devant lui */
    if (document.querySelector("dialog[open]")) return;
    /* Un négatif plein écran n'a rien à faire en mouvement réduit */
    const isStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setBreach(isStill ? "open" : "glitch");
  }, []));

  useEffect(() => {
    if (breach !== "open") return;
    dialogRef.current?.showModal();
    holdScroll(true);
    return () => holdScroll(false);
  }, [breach]);

  const close = () => dialogRef.current?.close();

  return (
    <>
      {breach === "glitch" && (
        <div className="breach" aria-hidden="true" onAnimationEnd={() => setBreach("open")} />
      )}
      {breach === "open" && (
        <dialog
          ref={dialogRef}
          className="terminal"
          aria-label="Terminal caché"
          onClose={() => setBreach("idle")}
          onClick={(event) => { if (event.target === event.currentTarget) close(); }}
        >
          <div className="terminal__screen">
            <p className="terminal__alert">Brèche détectée</p>
            <p>Bienvenue dans le terminal caché.</p>
            <p>Module CTF en cours de compilation. Restez à l’écoute.</p>
            <button type="button" className="button button--small" onClick={close}>
              <span>Refermer la brèche</span>
            </button>
          </div>
        </dialog>
      )}
    </>
  );
}
