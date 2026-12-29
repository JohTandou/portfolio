"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { lightTiers, rearm, TIERS, transmit } from "../engine/beacon";
import type { ContactFormData } from "../lib/contact";

export type Field = keyof ContactFormData;
export type SendStatus = "idle" | "sending" | "success" | "error";
type Values = Record<Field, string>;
type Errors = Partial<Record<Field, string>>;

const EMPTY: Values = { nom: "", email: "", entreprise: "", sujet: "", message: "" };
const EMAIL = "johtandou@gmail.com";

const FAILURES = {
  tooMany: `Trois envois ont déjà été tentés d’ici. Patientez un quart d’heure, ou écrivez-moi à ${EMAIL}. Votre texte est conservé.`,
  server: `Votre message n’est pas parti, le service d’envoi n’a pas répondu. Réessayez, ou écrivez-moi à ${EMAIL}. Votre texte est conservé.`,
  unavailable: `Votre message n’est pas parti, l’envoi depuis cette page est indisponible. Écrivez-moi à ${EMAIL}, je vous lirai là-bas. Votre texte est conservé.`,
  network: `Votre message n’est pas parti, la connexion semble coupée. Vérifiez-la, puis réessayez. Votre texte est conservé.`,
};

/* Le schéma est partagé avec l'API. Chargé à la demande : la page n'a pas à
   payer la bibliothèque de validation avant que quelqu'un n'écrive. */
const loadSchema = () => import("../lib/contact").then(({ contactSchema }) => contactSchema);

async function findErrors(values: Values): Promise<Errors> {
  const result = (await loadSchema()).safeParse(values);
  const errors: Errors = {};
  if (result.success) return errors;
  for (const { path, message } of result.error.issues) errors[path[0] as Field] ??= message;
  return errors;
}

/** Saisie, validation et envoi. Un champ n'est jamais signalé en erreur
 *  pendant qu'on l'écrit pour la première fois. */
export function useContactForm() {
  const [values, setValues] = useState<Values>(EMPTY);
  /** null tant qu'aucune validation n'a répondu : rien n'est encore réputé valide. */
  const [errors, setErrors] = useState<Errors | null>(null);
  const [visited, setVisited] = useState<ReadonlySet<Field>>(new Set());
  const [status, setStatus] = useState<SendStatus>("idle");
  const [failure, setFailure] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  const isValid = (field: Field) => Boolean(values[field]) && errors !== null && !errors[field];
  const tiers = TIERS.map(isValid);
  const tierKey = tiers.join();

  useEffect(() => {
    if (values === EMPTY) return;
    let isCurrent = true;
    findErrors(values).then((found) => { if (isCurrent) setErrors(found); }).catch(() => {
      /* Module introuvable (réseau coupé) : l'API validera à l'envoi */
    });
    return () => { isCurrent = false; };
  }, [values]);

  /* L'antenne suit les champs, étage par étage */
  useEffect(() => {
    if (status !== "success") lightTiers(tierKey.split(",").map((value) => value === "true"));
  }, [tierKey, status]);

  const change = useCallback((field: Field, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setStatus((current) => (current === "error" ? "idle" : current));
  }, []);
  const leave = useCallback((field: Field, value: string) => {
    if (value) setVisited((current) => new Set(current).add(field));
  }, []);

  async function send() {
    if (status === "sending") return;
    const found = await findErrors(values).catch(() => ({}) as Errors);
    setErrors(found);
    setVisited(new Set(Object.keys(EMPTY) as Field[]));
    const firstWrong = (Object.keys(EMPTY) as Field[]).find((field) => found[field]);
    if (firstWrong) {
      formRef.current?.querySelector<HTMLElement>(`[name="${firstWrong}"]`)?.focus();
      return;
    }

    setStatus("sending");
    const fail = (message: string) => {
      setFailure(message);
      setStatus("error");
    };
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (response.status === 429) return fail(FAILURES.tooMany);
      if (response.status === 503) return fail(FAILURES.unavailable);
      const answer = await response.json().catch(() => ({ success: false }));
      if (!answer.success) return fail(FAILURES.server);
      setStatus("success");
      transmit();
    } catch {
      fail(FAILURES.network);
    }
  }

  function restart() {
    /* Le nom et l'adresse restent : on n'écrit pas deux fois la même chose */
    setValues((current) => ({ ...current, sujet: "", message: "" }));
    setVisited(new Set());
    setStatus("idle");
    rearm();
  }

  return {
    formRef, values, status, failure, tiers, isValid, change, leave, send, restart, warmUp: loadSchema,
    errorOf: (field: Field) => (visited.has(field) ? errors?.[field] : undefined),
  };
}
