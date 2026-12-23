"use client";

import Image from "next/image";
import { useRef, type ReactNode } from "react";
import { useLoop } from "../hooks/useLoop";
import { useRally } from "../hooks/useRally";
import { useRovingFocus } from "../hooks/useRovingFocus";
import { useViewfinders } from "../hooks/useViewfinders";
import { COPY } from "../lib/copy";

/* Intérêts : « cadrer le réel, le couper, le ré-assembler ».
   Trois viseurs découpés dans la même rue. Chacun est un geste à essayer :
   renvoyer une balle, monter une boucle, déplacer le cadre. */

const STREET = "/backgrounds/interests.jpg";
const HIT_NAMES = ["silence", "grosse caisse", "claquement"];

/** Sur téléphone, les viseurs quittent l'image : chacun emporte son morceau. */
function Cutout({ focus }: { focus: string }) {
  return (
    <span className="lens__cutout" style={{ "--focus": focus } as React.CSSProperties}>
      <Image src={STREET} alt="" fill sizes="(max-width: 899px) 170vw, 1px" quality={70} />
    </span>
  );
}

function Caption({ title, line, children }: { title: string; line: string; children?: ReactNode }) {
  return (
    <div className="lens__caption">
      <h3>{title}</h3>
      <p>{line}</p>
      {children}
    </div>
  );
}

function Rally() {
  const { ballRef, phase, latency, message, action, play } = useRally();
  return (
    <li className="lens lens--rally">
      {/* Raccourci pour la souris et le doigt : le bouton dit la même chose */}
      <div className="lens__frame" data-lens="" data-phase={phase} onPointerDown={play}>
        <Cutout focus="44% 50%" />
        <svg viewBox="0 0 300 400" className="lens__drawing" aria-hidden="true">
          <path className="court" d="M0 352H300M150 352V296M138 296H162" />
          <path className="arc" d="M24 102Q102 102 180 352Q228 142 276 352" />
          <g ref={ballRef} className="ball"><circle r="11" /><path d="M-9 -6Q0 0 -6 9" /></g>
        </svg>
        {phase === "returned" && <span className="lens__score" aria-hidden="true">{latency}<small>ms</small></span>}
      </div>
      <Caption title="Tennis et padel" line="Réflexes calibrés pour basse latence.">
        <button type="button" className="button button--small" onClick={play}><span>{action}</span></button>
        <p className="lens__message" role="status">
          {phase === "returned" && <span className="sr-only">{latency} millisecondes. </span>}{message}
        </p>
      </Caption>
    </li>
  );
}

function Loop() {
  const { stageRef, pattern, isPlaying, step, toggleStep, togglePlay } = useLoop();
  const padsRef = useRef<HTMLDivElement>(null);
  useRovingFocus(padsRef);
  return (
    <li className="lens lens--loop">
      <div ref={stageRef} className="lens__frame" data-lens="">
        <Cutout focus="72% 50%" />
        <div ref={padsRef} className="pads" role="group" aria-label="Boucle de seize pas, flèches pour circuler">
          {pattern.map((hit, index) => (
            <button
              key={index}
              type="button"
              className="pad"
              data-hit={hit}
              data-now={step === index}
              aria-label={`Pas ${index + 1}, ${HIT_NAMES[hit]}`}
              onClick={() => toggleStep(index)}
            />
          ))}
        </div>
      </div>
      <Caption title="Beatmaking, MAO" line="Compositeur en chambre. Mêmes patterns de pensée qu’en code : structure et boucle.">
        <button type="button" className="button button--small" aria-pressed={isPlaying} onClick={togglePlay}>
          <span>{isPlaying ? "Arrêter la boucle" : "Écouter la boucle"}</span>
        </button>
        <p className="lens__message">Chaque case change de son : grosse caisse, claquement, silence.</p>
      </Caption>
    </li>
  );
}

function Framing() {
  return (
    <li className="lens lens--framing">
      <button type="button" className="lens__frame" data-lens="free" aria-label="Viseur photo : déplacez-le avec les flèches du clavier">
        <Cutout focus="62% 50%" />
        <svg viewBox="0 0 210 90" preserveAspectRatio="none" className="lens__drawing thirds" aria-hidden="true">
          <path vectorEffect="non-scaling-stroke" d="M70 0V90M140 0V90M0 30H210M0 60H210" />
        </svg>
        <span className="lens__grip" aria-hidden="true">Déplacez le cadre</span>
      </button>
      <Caption title="Photographie, vidéographie, montage" line="Cadrer le réel, le couper, le ré-assembler. Comme refactorer une codebase." />
    </li>
  );
}

export function InterestFeedSection() {
  const sectionRef = useRef<HTMLElement>(null);
  useViewfinders(sectionRef);

  return (
    <section ref={sectionRef} id="interests" className="interests" aria-labelledby="interests-title">
      <div className="interests__veil" data-veil="" aria-hidden="true" />
      <div className="interests__head">
        <h2 id="interests-title" className="interests__title" data-fall="lines">Ce qui nourrit mon regard.</h2>
        <p className="interests__intro" data-fall="lines">
          Mes réflexes et ma façon de construire aussi. Trois gestes à essayer.
        </p>
      </div>
      <ul className="interests__lenses">
        <Framing />
        <Rally />
        <Loop />
      </ul>
    </section>
  );
}
