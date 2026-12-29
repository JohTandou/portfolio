"use client";

import Image from "next/image";
import { ChargeControl } from "../components/ChargeControl";
import { TravelLink } from "../components/TravelLink";
import { useHeroScene } from "../hooks/useHeroScene";
import { COPY } from "../lib/copy";

/* ============================================================
   Direction esthétique : affiche de film noir, « Au sec ».
   Le nom est un toit : la pluie éclate dessus, le texte vit dessous.
   Plans, du fond vers l'avant : ville, pluie, nom, silhouette, texte.
   ============================================================ */

/* La même image sert de décor, de silhouette et de texture WebGL :
   mêmes réglages, donc une seule adresse et un seul téléchargement. */
const PLATE = {
  src: "/backgrounds/hero.jpg",
  sizes: "(max-width: 899px) 150vw, max(100vw, 178vh)",
  quality: 75,
} as const;

export function HeroSection({ cdiDuration }: { cdiDuration: string }) {
  const { sectionRef, progressRef, mode } = useHeroScene();

  return (
    <section id="hero" ref={sectionRef} className="hero" aria-labelledby="hero-name">
      <div className="hero__scene">
        <div className="hero__plate" aria-hidden="true">
          <Image {...PLATE} alt="" fill priority />
        </div>
        <div className="hero__veil" aria-hidden="true" />
        <div className="hero__stage" data-scene-slot="" aria-hidden="true" />

        {/* Garde de la navigation fixe : 32 px ici, 48 px de marge haute */}
        <div className="h-8" data-testid="hero-nav-spacer" />

        <div className="hero__roof" data-plane="name">
          <h1 id="hero-name" className="font-display hero__name">JOH TANDOU</h1>

          <div className="hero__shelter">
            <div className="hero__pitch">
              <h2 className="hero__title" data-fall="lines">{COPY.heroTitle}</h2>
              <p className="hero__tagline" data-fall="lines">{COPY.heroTagline}</p>
            </div>

            <div className="hero__actions" data-fall="block">
              <TravelLink className="button" to="contact">
                <span>Contacter Joh</span>
              </TravelLink>
              <ChargeControl mode={mode} progressRef={progressRef} />
            </div>

            <div className="hero__facts">
              <ul className="hero__proofs" data-fall="block">
                <li><TravelLink className="link" to="experience">Talan</TravelLink> SNCF et R&amp;D, en CDI</li>
                <li><TravelLink className="link" to="missions">TopSeeker</TravelLink> SaaS en production, 100+&nbsp;utilisateurs</li>
              </ul>
              <p data-fall="lines">{COPY.heroSubtitle(cdiDuration)}</p>
              <p className="font-mono hero__stack" data-fall="lines">{/* Le séparateur reste en fin de ligne, jamais au début */}
              {COPY.heroStack.replaceAll(" ·", "\u00a0·")}</p>
            </div>
          </div>
        </div>

        {/* La silhouette repasse devant le nom : même image, masque dérivé */}
        <div className="hero__figure" data-plane="figure" aria-hidden="true">
          <Image {...PLATE} alt="" fill priority />
        </div>
      </div>
    </section>
  );
}
