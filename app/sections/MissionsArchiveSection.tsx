"use client";

import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import { useEffect, useState, type MouseEvent } from "react";
import { describeAccess, MissionDossier } from "../components/MissionDossier";
import { MissionPlan } from "../components/MissionPlan";
import { registerPlugins } from "../engine/clock";
import { NARROW } from "../engine/ride";
import { useDossier } from "../hooks/useDossier";
import { COPY } from "../lib/copy";
import { formatTimeline } from "../lib/dates";
import { MISSIONS_DATA } from "../lib/missions";

/* Missions : une pièce maîtresse, puis un index.
   Le plan de la mission visée est projeté au-dessus de la table de
   l'atelier. Ouvrir un dossier, c'est prendre ce plan en main. */

const [LEAD, ...OTHERS] = MISSIONS_DATA;
const MISSION_IDS = MISSIONS_DATA.map(({ id }) => id);

export function MissionsArchiveSection() {
  const { sectionRef, dialogRef, openId, open, close, goTo } = useDossier(MISSION_IDS);
  const [aimedId, setAimedId] = useState(LEAD.id);

  /* Au défilement, la ligne qui passe à hauteur de lecture est visée */
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    registerPlugins();
    /* Sur téléphone la ligne est lue sous la fenêtre, donc plus bas : la dernière
       mission a ainsi le temps de montrer son plan avant le départ */
    const narrowQuery = window.matchMedia(NARROW);
    const readingLine = () => (narrowQuery.matches ? "74%" : "62%");
    const triggers = [...section.querySelectorAll<HTMLElement>("[data-mission]")].map((row) =>
      ScrollTrigger.create({
        trigger: row,
        start: () => `top ${readingLine()}`,
        end: () => `bottom ${readingLine()}`,
        onToggle: ({ isActive }) => isActive && setAimedId(row.dataset.mission!),
      }),
    );
    return () => triggers.forEach((trigger) => trigger.kill());
  }, [sectionRef]);

  function openFrom(event: MouseEvent, id: string) {
    /* Nouvel onglet demandé : l'adresse du dossier suffit */
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setAimedId(id);
    open(id);
  }

  return (
    <section id="missions" ref={sectionRef} className="missions" aria-labelledby="missions-title">
      <div className="projector" data-projector="" aria-hidden="true">
        <div className="projector__beam" />
        {MISSIONS_DATA.map(({ id }) => (
          <div key={id} className="projector__plan plan-figure" data-flip-id={`plan-${id}`} data-active={id === aimedId}>
            <MissionPlan missionId={id} />
          </div>
        ))}
      </div>

      <div className="missions__lead" data-mission={LEAD.id}>
        <h2 id="missions-title" className="missions__title" data-fall="lines">{COPY.missionsSubtitle}</h2>
        <h3 className="missions__name"><span data-flip-id={`name-${LEAD.id}`}>{LEAD.name}</span></h3>
        <p className="missions__pitch" data-fall="lines">{LEAD.pitch}</p>
        <div className="missions__actions">
          <a className="button" href={`#mission-${LEAD.id}`} aria-haspopup="dialog" onClick={(event) => openFrom(event, LEAD.id)}>
            <span>Ouvrir le dossier</span>
          </a>
          {LEAD.access.map((access) => (
            <a key={access.url} className="link missions__visit" href={access.url} target="_blank" rel="noopener noreferrer">
              {describeAccess(access)}<span className="sr-only"> (nouvel onglet)</span>
            </a>
          ))}
        </div>
      </div>

      <ol className="index">
        {OTHERS.map((mission) => (
          <li key={mission.id} data-mission={mission.id}>
            <a
              className="index__row"
              href={`#mission-${mission.id}`}
              aria-haspopup="dialog"
              data-aimed={mission.id === aimedId}
              onPointerEnter={(event) => event.pointerType === "mouse" && setAimedId(mission.id)}
              onFocus={() => setAimedId(mission.id)}
              onClick={(event) => openFrom(event, mission.id)}
            >
              <span className="index__name"><span data-flip-id={`name-${mission.id}`}>{mission.name}</span></span>
              <span className="index__kind">{mission.kind}</span>
              <span className="index__pitch">{mission.pitch}</span>
              <span className="font-mono index__period">{formatTimeline(mission.timeline)}</span>
            </a>
          </li>
        ))}
      </ol>

      <dialog
        ref={dialogRef}
        className="dossier"
        aria-label="Dossier de mission"
        data-lenis-prevent=""
        onCancel={(event) => { event.preventDefault(); close(); }}
      >
        <div className="dossier__ground" aria-hidden="true">
          {/* On reste dans l'atelier : chargée à la première ouverture seulement */}
          <Image src="/backgrounds/achievements.jpg" alt="" fill sizes="max(100vw, 178vh)" quality={75} loading="lazy" />
        </div>
        <div className="dossier__bar">
          <button type="button" className="nav__action" onClick={close}><span>Fermer le dossier</span></button>
        </div>
        {MISSIONS_DATA.map((mission, index) => {
          const next = MISSIONS_DATA[(index + 1) % MISSIONS_DATA.length];
          return (
            <MissionDossier
              key={mission.id}
              mission={mission}
              next={next}
              isOpen={mission.id === openId}
              onNext={() => { setAimedId(next.id); goTo(next.id); }}
            />
          );
        })}
      </dialog>
    </section>
  );
}
