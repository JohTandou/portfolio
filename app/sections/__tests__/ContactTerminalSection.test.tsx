import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetBeacon } from "@/engine/beacon";
import { render } from "@/lib/testing/render";
import { ContactTerminalSection } from "@/sections/ContactTerminalSection";

const COMPLETE = {
  nom: "Camille Dupont",
  email: "camille@exemple.com",
  sujet: "Refonte d’un outil métier",
  message: "Notre outil interne tombe dès que dix personnes s’en servent.",
};

const respond = (status: number, body: unknown) =>
  vi.fn(async () => ({ status, json: async () => body }) as Response);

let section: HTMLElement;
const field = (name: string) => section.querySelector<HTMLInputElement>(`[name="${name}"]`)!;
const lineOf = (name: string) => section.querySelector<HTMLElement>(`[data-field="${name}"]`)!;
const alertText = () => section.querySelector('[role="alert"]')?.textContent;

function write(name: string, value: string) {
  const input = field(name);
  const prototype = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
  /* React ignore une affectation directe : on passe par le setter natif */
  Object.getOwnPropertyDescriptor(prototype.prototype, "value")!.set!.call(input, value);
  act(() => { input.dispatchEvent(new Event("input", { bubbles: true })); });
}
const fillAll = () => Object.entries(COMPLETE).forEach(([name, value]) => write(name, value));
const submit = () => act(async () => {
  section.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
});
/** Laisse React rendre entre deux essais : le schéma arrive de façon asynchrone. */
async function settle(check: () => void) {
  for (let attempt = 0; attempt < 100; attempt++) {
    try { return check(); } catch { await act(() => new Promise((next) => setTimeout(next, 20))); }
  }
  check();
}

beforeEach(() => {
  section = render(<ContactTerminalSection />).querySelector<HTMLElement>("#contact")!;
});
afterEach(() => {
  resetBeacon();
  vi.unstubAllGlobals();
});

describe("ContactTerminalSection", () => {
  it("pose le formulaire sous son titre", () => {
    expect(section.querySelector("h2")?.textContent).toBe("Dites-moi ce qui doit tenir.");
    expect(section.querySelector(".contact__wall form")).not.toBeNull();
  });

  it.each([
    ["nom", "Votre nom"],
    ["email", "Votre email"],
    ["entreprise", "Votre entreprise"],
    ["sujet", "Le sujet"],
    ["message", "Votre message"],
  ])("relie le champ « %s » à son étiquette", (name, label) => {
    const element = section.querySelector<HTMLLabelElement>(`label[for="${name}"]`);
    expect(element?.textContent).toContain(label);
    expect(field(name).id).toBe(name);
  });

  it("n'exige pas l'entreprise, et le dit", () => {
    expect(field("entreprise").required).toBe(false);
    expect(lineOf("entreprise").textContent).toContain("facultatif");
  });

  it("propose l'envoi et l'adresse directe", () => {
    expect(section.querySelector('button[type="submit"]')?.textContent).toBe("Transmettre à Joh");
    expect(section.querySelector('a[href="mailto:johtandou@gmail.com"]')).not.toBeNull();
  });

  it("allume un étage par réponse valide", async () => {
    write("nom", COMPLETE.nom);
    expect(lineOf("nom").dataset.valid).toBe("false"); /* pas de feu vert avant la validation */
    await settle(() => expect(lineOf("nom").dataset.valid).toBe("true"));
    expect(lineOf("email").dataset.valid).toBe("false");
    expect(section.querySelector(".contact__progress")?.textContent).toBe("Encore trois réponses.");
    fillAll();
    await settle(() => expect(section.querySelector(".contact__progress")?.textContent).toContain("L’abri est complet"));
  });

  it("ne signale une erreur qu'après avoir quitté le champ", async () => {
    write("email", "camille@");
    write("nom", COMPLETE.nom);
    await settle(() => expect(lineOf("nom").dataset.valid).toBe("true"));
    expect(lineOf("email").dataset.valid).toBe("false");
    expect(field("email").getAttribute("aria-invalid")).toBe("false");

    act(() => { field("email").dispatchEvent(new FocusEvent("focusout", { bubbles: true })); });
    expect(field("email").getAttribute("aria-invalid")).toBe("true");
    const description = field("email").getAttribute("aria-describedby")!;
    expect(section.querySelector(`#${description}`)?.textContent).toBeTruthy();
  });

  it("envoi incomplet : mène au premier champ fautif, sans appeler l'API", async () => {
    const send = respond(200, { success: true });
    vi.stubGlobal("fetch", send);
    write("nom", COMPLETE.nom);
    await submit();
    await settle(() => expect(document.activeElement).toBe(field("email")));
    expect(send).not.toHaveBeenCalled();
  });

  it("envoi réussi : remplace le formulaire par un reçu qui prend le focus", async () => {
    const send = respond(200, { success: true });
    vi.stubGlobal("fetch", send);
    fillAll();
    await submit();
    await settle(() => expect(section.querySelector(".receipt h3")?.textContent).toBe("La pluie s’arrête."));
    expect(send).toHaveBeenCalledTimes(1);
    expect(JSON.parse((send.mock.calls[0] as unknown as [string, RequestInit])[1].body as string)).toMatchObject(COMPLETE);
    expect(document.activeElement).toBe(section.querySelector(".receipt h3"));
    expect(section.querySelector(".receipt")?.textContent).toContain(COMPLETE.email);

    act(() => section.querySelector<HTMLButtonElement>(".receipt__again")!.click());
    expect(field("nom").value).toBe(COMPLETE.nom);
    expect(field("message").value).toBe("");
  });

  it.each([
    ["trop de messages", respond(429, {}), "Patientez un quart d’heure"],
    ["service en panne", respond(500, { success: false }), "le service d’envoi n’a pas répondu"],
    ["envoi indisponible", respond(503, { success: false }), "Écrivez-moi à johtandou@gmail.com"],
    ["réseau coupé", vi.fn(async () => { throw new TypeError("réseau"); }), "la connexion semble coupée"],
  ])("%s : explique quoi faire et garde le texte", async (_, send, explanation) => {
    vi.stubGlobal("fetch", send);
    fillAll();
    await submit();
    await settle(() => expect(alertText()).toContain(explanation));
    expect(alertText()).toContain("Votre texte est conservé");
    expect(field("message").value).toBe(COMPLETE.message);
    expect(section.querySelector(".receipt")).toBeNull();
    expect(section.querySelector('a[href="mailto:johtandou@gmail.com"]')).not.toBeNull();
  });
});
