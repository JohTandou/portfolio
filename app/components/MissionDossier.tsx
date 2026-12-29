import type { MissionEntry } from "../types";
import { formatTimeline } from "../lib/dates";
import { MissionPlan } from "./MissionPlan";

/* Le dossier d'une mission : son plan en ouverture, puis les faits. */

/** La période est celle du projet, jamais celle de la mise en ligne. */
const describePeriod = ({ status, timeline }: MissionEntry) => {
  const period = formatTimeline(timeline);
  return status === "shipped" ? `Projet ${period}, en production` : `${status === "archived" ? "Terminé" : "En cours"}, ${period}`;
};

/** Un lien dit où il mène, jamais « SAAS_URL ». */
export function describeAccess({ label, url, type }: MissionEntry["access"][number]) {
  const host = new URL(url).host;
  if (type === "github") return "Lire le code sur GitHub";
  return label === "Documentation" ? "Lire la documentation" : `Ouvrir ${host}`;
}

interface MissionDossierProps {
  mission: MissionEntry;
  next: MissionEntry;
  isOpen: boolean;
  onNext: () => void;
}

export function MissionDossier({ mission, next, isOpen, onNext }: MissionDossierProps) {
  const isStudy = mission.classification.startsWith("ACADEMIC");
  return (
    <article className="dossier__sheet" hidden={!isOpen} aria-labelledby={`dossier-${mission.id}`}>
      <header className="dossier__opening">
        <div className="dossier__plan plan-figure" data-flip-id={`plan-${mission.id}`} data-dossier-plan="">
          <MissionPlan missionId={mission.id} />
        </div>
        <h2 id={`dossier-${mission.id}`} className="dossier__name">
          <span data-flip-id={`name-${mission.id}`} data-dossier-name="">{mission.name}</span>
        </h2>
        <div className="dossier__card" data-dossier-item="">
          <p className="dossier__kind">{mission.kind}</p>
          <p className="font-mono dossier__period">
            {isStudy ? formatTimeline(mission.timeline) : describePeriod(mission)}
          </p>
        </div>
      </header>

      <div className="dossier__body">
        <p className="dossier__briefing" data-dossier-item="">{mission.briefing}</p>
        {mission.highlight && (
          <p className="dossier__figure" data-dossier-item="">
            <span className="dossier__value">{mission.highlight.value}</span> {mission.highlight.label}
          </p>
        )}
        <div className="dossier__work" data-dossier-item="">
          {mission.chapters ? mission.chapters.map((title, index) => (
            <section key={title} className="dossier__chapter">
              <h3>{title}</h3>
              <ul>
                {mission.objectives[index].split(", ").map((item) => <li key={item}>{item}</li>)}
              </ul>
            </section>
          )) : (
            <>
              <h3>Ce que j’ai construit</h3>
              <ul>
                {mission.objectives.map((objective) => <li key={objective}>{objective}</li>)}
              </ul>
            </>
          )}
        </div>
        <div className="dossier__means" data-dossier-item="">
          <h3>Avec</h3>
          <p className="font-mono">{mission.arsenal.join(", ")}</p>
          {mission.access.length > 0 && (
            <ul className="dossier__links">
              {mission.access.map((access, index) => (
                <li key={access.url}>
                  <a className={index === 0 ? "button" : "link"} href={access.url} target="_blank" rel="noopener noreferrer">
                    <span>{describeAccess(access)}</span>
                    <span className="sr-only"> (nouvel onglet)</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <a
        className="dossier__next"
        href={`#mission-${next.id}`}
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey) return;
          event.preventDefault();
          onNext();
        }}
      >
        <span className="dossier__next-label">Dossier suivant</span>
        <span className="dossier__next-name">{next.name}</span>
      </a>
    </article>
  );
}
