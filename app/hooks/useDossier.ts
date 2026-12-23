"use client";

import { gsap } from "gsap";
import type { Flip as FlipPlugin } from "gsap/Flip";
import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { holdScroll, travelTo } from "../engine/clock";
import { FALL, registerEasing } from "../engine/easing";

/* ============================================================
   Ouverture en continuité : le plan quitte la table, grandit et devient
   l'ouverture du dossier ; le nom fait le même trajet.
   Adresse partageable (#mission-…), bouton retour, Échap, focus rendu.
   ============================================================ */

const HASH = "#mission-";
const isStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Chargé quand les missions approchent : la première visite n'attend pas un
 *  effet qu'elle n'a pas encore demandé. Sans lui, le dossier s'ouvre sans vol. */
let Flip: typeof FlipPlugin | null = null;

async function loadFlip() {
  const plugin = (await import("gsap/Flip")).Flip;
  gsap.registerPlugin(plugin);
  Flip = plugin;
}

export function useDossier(missionIds: readonly string[]) {
  const sectionRef = useRef<HTMLElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const openIdRef = useRef<string | null>(null);
  /** Vrai si l'ouverture a ajouté une étape à l'historique. */
  const hasEntryRef = useRef(false);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);

  const show = useCallback((id: string | null) => {
    openIdRef.current = id;
    flushSync(() => setOpenId(id));
  }, []);

  /** Les deux éléments partagés, dans la section puis dans le dossier. */
  const findPair = useCallback((id: string) => {
    const find = (root: Element | null, key: string) =>
      root?.querySelector<HTMLElement>(`[data-flip-id="${key}-${id}"]`) ?? null;
    return ["plan", "name"].map((key) => ({
      source: find(sectionRef.current, key),
      target: find(dialogRef.current, key),
    }));
  }, []);

  /** Un plan ne peut pas être à deux endroits : l'original s'efface pendant
   *  que le dossier l'a en main. */
  const hideSources = useCallback((id: string | null) => {
    const shared = sectionRef.current?.querySelectorAll<HTMLElement>(":scope > :not(dialog) [data-flip-id]") ?? [];
    shared.forEach((element) => {
      element.style.opacity = id && element.dataset.flipId?.endsWith(`-${id}`) ? "0" : "";
    });
  }, []);

  const open = useCallback((id: string, { fromAddress = false } = {}) => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    if (!fromAddress) {
      history.pushState(null, "", HASH + id);
      hasEntryRef.current = true;
    }

    registerEasing();
    const canFly = !isStill() && !fromAddress;
    const state = canFly && Flip
      ? Flip.getState(findPair(id).flatMap(({ source }) => source ?? []))
      : null;

    show(id);
    hideSources(id);
    dialog.showModal();
    dialog.scrollTop = 0;
    holdScroll(true);
    if (isStill()) return;

    const timeline = gsap.timeline();
    timelineRef.current = timeline;
    timeline.fromTo(dialog.querySelector(".dossier__ground"),
      { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.7, ease: FALL }, 0);
    if (state && Flip) {
      const targets = findPair(id).flatMap(({ target }) => target ?? []);
      timeline.add(Flip.from(state, { targets, duration: 0.95, ease: FALL, scale: true }), 0);
    }
    timeline.from(dialog.querySelectorAll("article:not([hidden]) [data-dossier-item], .dossier__bar"), {
      clipPath: "inset(0% 0% 100% 0%)", y: -18, duration: 0.6, stagger: 0.07, ease: FALL, clearProps: "clipPath,transform",
    }, 0.5);
  }, [findPair, hideSources, show]);

  const finishClosing = useCallback(() => {
    const dialog = dialogRef.current;
    hideSources(null);
    dialog?.close();
    show(null);
    holdScroll(false);
  }, [hideSources, show]);

  /** Le chemin inverse : le fond remonte, le plan et le nom rejoignent leur
   *  place avant d'être découverts, sans jamais croiser le texte. */
  const playClosing = useCallback(() => {
    const dialog = dialogRef.current;
    const id = openIdRef.current;
    if (!dialog?.open || !id) return;
    timelineRef.current?.progress(1).kill();
    if (isStill()) {
      finishClosing();
      return;
    }
    dialog.scrollTo({ top: 0 });
    const pairs = Flip ? findPair(id).filter(({ source, target }) => source?.offsetParent && target) : [];
    const timeline = gsap.timeline({
      onComplete() {
        finishClosing();
        gsap.set(pairs.map(({ target }) => target), { clearProps: "all" });
        gsap.set(dialog.querySelectorAll("[data-dossier-item], .dossier__bar, .dossier__ground, .dossier__next"), { clearProps: "all" });
      },
    });
    timelineRef.current = timeline;
    timeline
      .to(dialog.querySelectorAll("article:not([hidden]) :is([data-dossier-item], .dossier__next), .dossier__bar"), { autoAlpha: 0, duration: 0.18, ease: "none" }, 0)
      .to(dialog.querySelector(".dossier__ground"), { clipPath: "inset(0% 0% 100% 0%)", duration: 0.7, ease: FALL }, 0.05);
    pairs.forEach(({ source, target }) => {
      const flight = Flip?.fit(target, source!, { scale: true, duration: 0.5, ease: FALL });
      if (flight) timeline.add(flight as gsap.core.Tween, 0);
    });
  }, [findPair, finishClosing]);

  const close = useCallback(() => {
    /* Le bouton retour et le bouton Fermer suivent le même chemin */
    if (hasEntryRef.current) history.back();
    else {
      history.replaceState(null, "", "#missions");
      playClosing();
    }
  }, [playClosing]);

  const goTo = useCallback((id: string) => {
    history.replaceState(null, "", HASH + id);
    hideSources(id);
    timelineRef.current?.progress(1).kill();
    show(id);
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.scrollTop = 0;
    dialog.querySelector<HTMLElement>(".dossier__bar button")?.focus();
    if (isStill()) return;
    timelineRef.current = gsap.timeline()
      .from(dialog.querySelectorAll("article:not([hidden]) :is([data-dossier-plan], [data-dossier-name])"), {
        clipPath: "inset(0% 0% 100% 0%)", duration: 0.8, stagger: 0.08, ease: FALL, clearProps: "clipPath",
      })
      .from(dialog.querySelectorAll("article:not([hidden]) [data-dossier-item]"), {
        clipPath: "inset(0% 0% 100% 0%)", y: -18, duration: 0.6, stagger: 0.07, ease: FALL, clearProps: "clipPath,transform",
      }, 0.3);
  }, [hideSources, show]);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      /* Réseau coupé : le dossier s'ouvrira simplement sans vol */
      if (!isStill()) loadFlip().catch(() => {});
    }, { rootMargin: "200% 0px" });
    observer.observe(sectionRef.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const readAddress = () => {
      const id = location.hash.startsWith(HASH) ? location.hash.slice(HASH.length) : null;
      return id && missionIds.includes(id) ? id : null;
    };
    const handleReturn = () => {
      const id = readAddress();
      if (!id) {
        hasEntryRef.current = false;
        playClosing();
      } else if (!dialogRef.current?.open) {
        hasEntryRef.current = true;
        open(id, { fromAddress: true });
      }
    };
    window.addEventListener("popstate", handleReturn);

    /* Lien partagé vers un dossier : on se place aux missions, puis on ouvre */
    const shared = readAddress();
    let frame = 0;
    if (shared) {
      frame = requestAnimationFrame(() => {
        travelTo("missions", { isInstant: true });
        open(shared, { fromAddress: true });
      });
    }
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("popstate", handleReturn);
    };
  }, [missionIds, open, playClosing]);

  return { sectionRef, dialogRef, openId, open, close, goTo };
}
