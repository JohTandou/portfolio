"use client";

import { useEffect, useRef } from "react";
import { FormField } from "../components/FormField";
import { travelToOffset } from "../engine/clock";
import { useContactForm, type Field } from "../hooks/useContactForm";

/* Contact : quatre réponses, quatre étages d'antenne. Chaque réponse valide
   agrandit l'abri autour d'elle (app/engine/beacon.ts) ; l'envoi l'étend à
   toute la ville et la pluie s'arrête. */

interface FieldText {
  name: Field;
  label: string;
  placeholder: string;
  type?: "email";
  autoComplete?: string;
  rows?: number;
  tier?: number;
}

const FIELDS: readonly FieldText[] = [
  { name: "nom", label: "Votre nom", placeholder: "Camille Dupont", autoComplete: "name", tier: 1 },
  { name: "email", label: "Votre email", placeholder: "camille@exemple.com", type: "email", autoComplete: "email", tier: 2 },
  { name: "entreprise", label: "Votre entreprise", placeholder: "Mon entreprise", autoComplete: "organization" },
  { name: "sujet", label: "Le sujet", placeholder: "Refonte d’un outil métier", tier: 3 },
  { name: "message", label: "Votre message", placeholder: "Le besoin, le contexte, ce qui ne doit surtout pas tomber.", rows: 3, tier: 4 },
];

function progressText(count: number): string {
  if (count === 4) return "L’abri est complet. Il n’attend plus que l’envoi.";
  if (count === 0) return "Quatre réponses allument l’antenne et dressent l’abri.";
  return count === 3 ? "Encore une réponse." : `Encore ${count === 1 ? "trois" : "deux"} réponses.`;
}

export function ContactTerminalSection() {
  const form = useContactForm();
  const { status, values, tiers } = form;
  const isSending = status === "sending";
  const isSent = status === "success";
  const sectionRef = useRef<HTMLElement>(null);
  const receiptRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    /* Le bouton cliqué vient de disparaître : le focus va au message qui le remplace */
    if (!isSent || !receiptRef.current) return;
    receiptRef.current.focus({ preventScroll: true });
    /* Sur téléphone, on a envoyé depuis le bas du formulaire : on remonte
       voir l'antenne partir et lire la réponse */
    const top = sectionRef.current!.getBoundingClientRect().top;
    if (top < -window.innerHeight * 0.1) travelToOffset(top + window.scrollY);
  }, [isSent]);

  return (
    <section ref={sectionRef} id="contact" className="contact" aria-labelledby="contact-title">
      <div className="contact__wall">
        <h2 id="contact-title" className="contact__title" data-fall="lines">Dites-moi ce qui doit tenir.</h2>

        {isSent ? (
          <div className="receipt">
            <p className="receipt__code">Message transmis</p>
            <h3 ref={receiptRef} tabIndex={-1} className="receipt__title">La pluie s’arrête.</h3>
            <p className="receipt__text">
              Merci {values.nom}. Votre message est arrivé, je vous répondrai à <strong>{values.email}</strong>.
            </p>
            <button type="button" className="receipt__again" onClick={form.restart}>
              <span className="link">Écrire un autre message</span>
            </button>
          </div>
        ) : (
          <form
            ref={form.formRef}
            className="contact__form"
            noValidate
            aria-busy={isSending}
            onFocus={() => { void form.warmUp().catch(() => undefined); }}
            onSubmit={(event) => {
              event.preventDefault();
              void form.send();
            }}
          >
            {FIELDS.map(({ name, ...field }) => (
              <FormField
                key={name}
                {...field}
                name={name}
                value={values[name]}
                error={form.errorOf(name)}
                isValid={form.isValid(name)}
                isDisabled={isSending}
                onChange={(value) => form.change(name, value)}
                onLeave={(value) => form.leave(name, value)}
              />
            ))}
            <div className="contact__send">
              <button type="submit" className="button" aria-disabled={isSending}>
                <span>{isSending ? "Transmission en cours" : "Transmettre à Joh"}</span>
              </button>
              <p className="contact__progress">{progressText(tiers.filter(Boolean).length)}</p>
            </div>
            <p className="contact__failure" role="alert">{status === "error" ? form.failure : ""}</p>
          </form>
        )}

        <p className="contact__direct">
          Ou directement&nbsp;: <a className="link" href="mailto:johtandou@gmail.com">johtandou@gmail.com</a>
        </p>
      </div>
    </section>
  );
}
