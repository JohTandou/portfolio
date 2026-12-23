import { Fragment } from "react";
import { TravelLink } from "../components/TravelLink";
import { COPY } from "../lib/copy";

/* En équipe : un tour de parole autour de la table lumineuse.
   Celui qui parle prend la lumière dans la salle (app/scene/district.ts).
   D'abord ce que je fais, puis où je l'ai fait. */

/** Un lieu cité mène à la mission qui le prouve. */
interface Reference {
  label: string;
  to: string;
}

interface Speech {
  name: string;
  claim: string;
  proof: readonly (string | Reference)[];
}

const SNCF = { label: "SNCF", to: "experience-talan-sncf" };

const SPEECHES: readonly Speech[] = [
  {
    name: "Adaptation",
    claim: "J’entre vite dans un nouveau métier, ses contraintes et ses outils.",
    proof: [
      "Xamarin pour les ", { label: "chauffeurs VTC", to: "experience-digit-xamarin" },
      ", React/FastAPI pour des ", { label: "managers", to: "experience-hardis-react" },
      ", Angular en ", { label: "R&D", to: "experience-talan-rd" }, " puis Java/Swing à la ", SNCF, ".",
    ],
  },
  {
    name: "Sens du terrain",
    claim: "Une solution n’a de valeur que si elle fonctionne dans la vraie journée de ses utilisateurs.",
    proof: [
      "Je ne livre pas à distance : support de 20 utilisateurs chez ", { label: "Hardis", to: "experience-hardis-react" },
      ", recettes et mise en production à la ", SNCF, ".",
    ],
  },
  {
    name: "Fiabilité",
    claim: "Je sécurise les cas concrets avant qu’ils ne deviennent des incidents utilisateurs.",
    proof: ["Tests JUnit et Pytest, validateurs, scripts SQL, tests de robustesse."],
  },
  {
    name: "Esprit d’équipe",
    claim: "J’avance avec le collectif, j’assume ma part et je passe le relais proprement.",
    proof: [
      "Daily scrums, collaboration avec les équipes métier et relais Talan à l’Ekiden. Habitué aux environnements hybrides et aux collaborations distribuées.",
    ],
  },
  {
    name: "Curiosité appliquée",
    claim: "Je transforme une veille sur les agents de code en expérimentations concrètes, sans déléguer le jugement.",
    proof: [
      "De Devoxx à ", { label: "Swarm", to: "missions" },
      ", puis à ce portfolio : mieux cartographier, planifier, tester et fiabiliser.",
    ],
  },
];

export function HumanProtocolsSection() {
  return (
    <section id="human-protocols" className="team" aria-labelledby="team-title">
      <div className="team__chair">
        <h2 id="team-title" className="team__title" data-fall="lines">Autour de la table.</h2>
        <p className="team__intro" data-fall="lines">{COPY.humanProtocolsSubtitle}</p>
      </div>
      <ol className="team__talk">
        {SPEECHES.map(({ name, claim, proof }) => (
          <li key={name} className="speech" data-speech="">
            <h3 className="speech__name" data-fall="lines">{name}</h3>
            <p className="speech__claim" data-fall="lines">{claim}</p>
            <p className="speech__proof">
              {proof.map((piece, index) => typeof piece === "string"
                ? <Fragment key={index}>{piece}</Fragment>
                : <TravelLink key={index} to={piece.to} className="link">{piece.label}</TravelLink>)}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
