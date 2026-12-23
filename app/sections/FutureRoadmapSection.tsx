import { COPY } from "../lib/copy";

/* Objectifs : une mise au point, du plus proche au plus lointain.
   L'image fait le point sur la silhouette, puis sur les lampes de la
   passerelle, puis sur la ville (app/scene/rooftop.ts). Les mots font pareil. */

const HORIZONS = [
  { id: "now", when: "Aujourd’hui", ...COPY.roadmap.now },
  { id: "mid", when: "Ensuite", ...COPY.roadmap.mid },
  { id: "long", when: "Plus loin", ...COPY.roadmap.long },
];

export function FutureRoadmapSection() {
  return (
    <section id="roadmap" className="horizons" aria-labelledby="roadmap-title">
      <div className="horizons__stage">
        <div className="horizons__head">
          <h2 id="roadmap-title" className="horizons__title" data-fall="lines" data-late="">La suite, de près puis de loin.</h2>
          <p className="horizons__intro" data-fall="lines" data-late="">{COPY.roadmapSubtitle}</p>
        </div>

        {/* Bague de mise au point : sur grand écran, elle porte les trois mots */}
        <div className="horizons__ring" data-fall="block" data-late="" role="group" aria-label="Faire le point sur une échéance">
          {HORIZONS.map(({ id, when }, index) => (
            <button key={id} type="button" className="ring__stop" data-ring="" aria-current={index === 0 ? "true" : undefined}>
              <span className="ring__sharp">{when}</span>
              <span className="ring__soft" aria-hidden="true">{when}</span>
            </button>
          ))}
        </div>

        <ol className="horizons__list">
          {HORIZONS.map(({ id, when, title, manifesto }, index) => (
            <li key={id} className="horizon" data-horizon={id} data-sharp={index === 0 ? "" : undefined}>
              <h3 className="horizon__when">{when}</h3>
              <p className="horizon__goal">{title}</p>
              <p className="horizon__text">{manifesto}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
