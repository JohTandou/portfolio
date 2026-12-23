"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { COPY } from "../lib/copy";

/* Langues : la même phrase, trois fois.
   L'épaisseur des lettres suit le niveau. Les morceaux qui se répondent
   s'éclairent ensemble : on voit que la traduction est comprise, pas récitée. */

interface Phrase {
  lang: string;
  name: string;
  level: string;
  proofs: readonly string[];
  /** Les quatre morceaux se correspondent d'une langue à l'autre. */
  parts: readonly [string, string, string, string];
  /** Morceau après lequel la phrase passe à la ligne. */
  breakAfter: number;
}

const PHRASES: readonly Phrase[] = [
  {
    lang: "fr", name: "Français", level: "Langue maternelle", proofs: [],
    parts: ["Je construis", "des applications", "qui résistent", "au réel."], breakAfter: 1,
  },
  {
    lang: "en", name: "Anglais", level: "C1, avancé",
    proofs: ["TOEIC 840/990, 2023", "C1 Advanced English Certificate, ILSC Education Group, Montréal, Canada, 2023"],
    parts: ["I build", "applications", "that hold up", "in the real world."], breakAfter: 1,
  },
  {
    lang: "es", name: "Espagnol", level: "B1, intermédiaire", proofs: [],
    parts: ["Construyo", "aplicaciones", "que resisten", "la realidad."], breakAfter: 1,
  },
];

/** Au repos, la lecture avance d'un morceau à ce rythme. */
const READING_PACE = 1.7;

export function LanguageModulesSection() {
  const sectionRef = useRef<HTMLElement>(null);
  /** null : toute la phrase est éclairée. */
  const [spoken, setSpoken] = useState<number | null>(null);
  const [aimed, setAimed] = useState<number | null>(null);
  const isAimed = aimed !== null;

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || isAimed || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let next: gsap.core.Tween | null = null;
    const advance = () => {
      /* Quatre morceaux, puis la phrase entière */
      setSpoken((current) => (current === null ? 0 : current === 3 ? null : current + 1));
      next = gsap.delayedCall(READING_PACE, advance);
    };
    const observer = new IntersectionObserver(([entry]) => {
      next?.kill();
      next = entry.isIntersecting ? gsap.delayedCall(READING_PACE, advance) : null;
    }, { threshold: 0.35 });
    observer.observe(section);
    return () => {
      observer.disconnect();
      next?.kill();
    };
  }, [isAimed]);

  const active = aimed ?? spoken;

  return (
    <section ref={sectionRef} id="languages" className="tongues" aria-labelledby="languages-title" data-reading={active !== null}>
      <div className="tongues__head">
        <h2 id="languages-title" className="tongues__title" data-fall="lines">La même phrase, trois langues.</h2>
        <p className="tongues__intro" data-fall="lines">
          {COPY.languageModulesSubtitle} L’épaisseur des lettres suit mon niveau.
        </p>
      </div>
      <ul className="tongues__list" onPointerLeave={() => setAimed(null)}>
        {PHRASES.map(({ lang, name, level, proofs, parts, breakAfter }) => (
          <li key={lang} className="tongue" data-lang={lang}>
            <p className="tongue__phrase" lang={lang} data-fall="block">
              {parts.map((part, index) => (
                <span key={part}>
                  <span
                    className="tongue__part"
                    data-lit={active === index}
                    onPointerEnter={(event) => event.pointerType === "mouse" && setAimed(index)}
                  >
                    {part}
                  </span>
                  {index === breakAfter ? <br /> : " "}
                </span>
              ))}
            </p>
            <div className="tongue__level">
              <h3>{name}</h3>
              <p>{level}</p>
              {proofs.map((proof) => <p key={proof} className="tongue__proof">{proof}</p>)}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
