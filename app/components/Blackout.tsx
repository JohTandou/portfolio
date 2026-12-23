"use client";

import Image from "next/image";
import { useBlackout } from "../hooks/useBlackout";

/** Le seul lieu que personne n'a abrité : la ville du hero, courant coupé. */
export function Blackout() {
  const { sceneRef, relight } = useBlackout();

  return (
    <div ref={sceneRef} className="blackout">
      <div className="hero__plate" aria-hidden="true">
        <Image src="/backgrounds/hero.jpg" alt="" fill priority sizes="(max-width: 899px) 150vw, max(100vw, 178vh)" quality={75} />
      </div>
      <div className="hero__stage" data-scene-slot="" aria-hidden="true" />
      <div className="blackout__roof">
        <p className="hero__name blackout__code font-display" data-blackout-code="">404</p>
        <div className="blackout__text">
          <h1 className="blackout__title" data-fall="lines">Secteur non trouvé.</h1>
          <p data-fall="lines">
            Le courant est coupé ici&nbsp;: aucun secteur ne correspond à cette adresse. Le reste de la ville, lui, tient toujours.
          </p>
          {/* Vrai lien : il marche sans script, et s'ouvre dans un onglet */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- la navigation est conduite par relight() */}
          <a href="/" className="button" onClick={relight}><span>Rallumer et revenir</span></a>
        </div>
      </div>
    </div>
  );
}
