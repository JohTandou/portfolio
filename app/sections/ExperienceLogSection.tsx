import { COPY } from "../lib/copy";
import { formatPeriod } from "../lib/dates";
import { EXPERIENCE_DATA } from "../lib/experience";
import type { ExperienceEntry } from "../types";

/* Expérience : on avance dans le couloir, une lampe par mission.
   Le chiffre à retenir se tient debout sur le sol mouillé ; il ne fait que
   redire, en grand, un fait écrit dans la mission. */

const DISPLAY_COMPANY: Record<string, string> = { TALAN: "Talan", "HARDIS GROUP": "Hardis Group" };

/** Taille de chaque chiffre, accordée à sa place dans le couloir (useVoyage). */
const STATURES = [1, 1.12, 0.86, 1.18, 1.7];

function StandingFigure({ entry, stature }: { entry: ExperienceEntry; stature: number }) {
  const { value, label } = entry.highlight;
  return (
    <div className="corridor__figure" data-figure="" style={{ "--chars": Math.max(value.length, 2), "--stature": stature } as React.CSSProperties}>
      <span className="corridor__value">{value}</span>
      <span className="corridor__label">{label}</span>
      <span className="corridor__echo">{value}</span>
    </div>
  );
}

function Mission({ entry }: { entry: ExperienceEntry }) {
  const isInternship = entry.status === "internship";
  return (
    <li id={`experience-${entry.id}`} className="job" data-step="">
      <h3 className="job__title">
        <span className="job__company" data-fall="lines">{DISPLAY_COMPANY[entry.company] ?? entry.company}</span>
        <span className="job__client" data-fall="lines">{entry.client}</span>
      </h3>
      <p className="job__role">
        {entry.role.replace(" (Internship)", "")}{isInternship ? ", stage" : ""}
        <span className="font-mono job__period">{formatPeriod(entry.startDate, entry.endDate)}, {entry.location}</span>
      </p>
      <p className="job__mission">{entry.mission}</p>
      <ul className="job__impact">
        {entry.impact.map((fact) => <li key={fact}>{fact}</li>)}
      </ul>
      <p className="font-mono job__stack">{entry.stack.join(", ")}</p>
    </li>
  );
}

export function ExperienceLogSection() {
  return (
    <section id="experience" className="experience" aria-labelledby="experience-title">
      <div className="corridor" aria-hidden="true">
        {EXPERIENCE_DATA.map((entry, index) => (
          <StandingFigure key={entry.id} entry={entry} stature={STATURES[index % STATURES.length]} />
        ))}
      </div>
      <div className="experience__wall">
        <h2 id="experience-title" className="experience__title" data-fall="lines" data-late="">{COPY.experienceSubtitle}</h2>
        <ol className="experience__list">
          {EXPERIENCE_DATA.map((entry) => <Mission key={entry.id} entry={entry} />)}
        </ol>
      </div>
    </section>
  );
}
