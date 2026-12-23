import Image from "next/image";
import { COPY } from "../lib/copy";

/* Identité : portrait et déclaration.
   Le portrait est accroché au mur sombre, la phrase traverse la pièce. */

const SCHOOLS = [
  { name: "EFREI Paris", degree: "Diplôme d’ingénieur", years: "2021 à 2023" },
  { name: "Université Paris Cité", degree: "Licence Informatique et Applications", years: "2018 à 2021" },
];

export function IdentitySection() {
  return (
    <section id="identity" className="identity" aria-labelledby="identity-title">
      <figure className="identity__portrait" data-fall="block">
        <Image
          src="/identity-photo.jpg"
          alt="Portrait de Joh Tandou"
          fill
          sizes="(max-width: 899px) 45vw, 24vw"
          quality={80}
        />
      </figure>

      <h2 id="identity-title" className="identity__statement" data-fall="lines">
        {COPY.identityStatement}
      </h2>

      <div className="identity__facts">
        <p className="identity__bio" data-fall="lines">{COPY.identityBio}</p>
        <dl className="identity__list" data-fall="block">
          <div>
            <dt>{COPY.identityLocation}</dt>
            <dd>{COPY.identityStatut}</dd>
            <dd>3 ans d’expérience</dd>
          </div>
          {SCHOOLS.map(({ name, degree, years }) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{degree}</dd>
              <dd>{years}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
