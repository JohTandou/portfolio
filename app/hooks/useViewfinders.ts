"use client";

import { gsap } from "gsap";
import { useEffect, type RefObject } from "react";
import { passage } from "../engine/journey";
import { NARROW } from "../engine/ride";

/* ============================================================
   Trois viseurs sur une seule image.
   Un voile couvre la rue ; chaque viseur y est un trou. La scène reçoit
   les mêmes rectangles : elle y fait le point et y arrête la pluie.
   ============================================================ */

const KEY_STEP = 24;
const KEYS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
};

export function useViewfinders(sectionRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const veil = section.querySelector<HTMLElement>("[data-veil]")!;
    const frames = [...section.querySelectorAll<HTMLElement>("[data-lens]")];
    const handle = section.querySelector<HTMLButtonElement>("[data-lens='free']")!;
    /* Le cadre emporte sa légende, elle ne reste jamais seule au milieu de la rue */
    const carried = handle.closest("li")!;
    const narrowQuery = window.matchMedia(NARROW);
    const shift = { x: 0, y: 0 };

    function cut() {
      const origin = section!.getBoundingClientRect();
      if (narrowQuery.matches) {
        passage.lenses = [];
        return;
      }
      const boxes = frames.map((frame) => frame.getBoundingClientRect());
      passage.lenses = boxes.map(({ left, top, width, height }) => ({ x: left, y: top + window.scrollY, width, height }));
      const holes = boxes.map(({ left, right, top, bottom }) => {
        const [x1, x2, y1, y2] = [left - origin.left, right - origin.left, top - origin.top, bottom - origin.top];
        return `${x1}px ${y1}px, ${x2}px ${y1}px, ${x2}px ${y2}px, ${x1}px ${y2}px, ${x1}px ${y1}px, 0 0`;
      });
      veil.style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${holes.join(", ")})`;
    }

    /** Déplace le viseur libre, entre la barre et les viseurs du dessous. */
    function moveBy(dx: number, dy: number) {
      const area = section!.getBoundingClientRect();
      const floor = Math.min(...frames.filter((frame) => frame !== handle).map((frame) => frame.getBoundingClientRect().top));
      const box = carried.getBoundingClientRect();
      const left = carried.parentElement!.getBoundingClientRect().left;
      const margin = 16;
      shift.x += Math.min(Math.max(dx, left - box.left), area.right - margin - box.right);
      shift.y += Math.min(Math.max(dy, area.top + margin - box.top), floor - margin - box.bottom);
      gsap.set(carried, { x: shift.x, y: shift.y });
      cut();
    }

    let grip: { x: number; y: number } | null = null;
    function handleDown(event: PointerEvent) {
      if (narrowQuery.matches || event.button !== 0) return;
      grip = { x: event.clientX, y: event.clientY };
      handle.setPointerCapture(event.pointerId);
      handle.dataset.held = "true";
    }
    function handleMove(event: PointerEvent) {
      if (!grip) return;
      moveBy(event.clientX - grip.x, event.clientY - grip.y);
      grip = { x: event.clientX, y: event.clientY };
    }
    function handleUp() {
      grip = null;
      delete handle.dataset.held;
    }
    function handleKey(event: KeyboardEvent) {
      const direction = KEYS[event.key];
      if (!direction || narrowQuery.matches) return;
      event.preventDefault();
      const step = event.shiftKey ? KEY_STEP * 4 : KEY_STEP;
      moveBy(direction[0] * step, direction[1] * step);
    }

    function reset() {
      /* Sur téléphone le cadre est fixe : pas d'arrêt de tabulation sans effet */
      handle.disabled = narrowQuery.matches;
      Object.assign(shift, { x: 0, y: 0 });
      gsap.set(carried, { x: 0, y: 0 });
      cut();
    }
    reset();
    /* La page entière est observée : un lieu plus haut qui change de taille
       déplace aussi les viseurs */
    const layout = new ResizeObserver(cut);
    layout.observe(section);
    layout.observe(document.body);
    narrowQuery.addEventListener("change", reset);
    handle.addEventListener("pointerdown", handleDown);
    handle.addEventListener("pointermove", handleMove);
    handle.addEventListener("pointerup", handleUp);
    handle.addEventListener("pointercancel", handleUp);
    handle.addEventListener("keydown", handleKey);

    return () => {
      layout.disconnect();
      narrowQuery.removeEventListener("change", reset);
      handle.removeEventListener("pointerdown", handleDown);
      handle.removeEventListener("pointermove", handleMove);
      handle.removeEventListener("pointerup", handleUp);
      handle.removeEventListener("pointercancel", handleUp);
      handle.removeEventListener("keydown", handleKey);
      passage.lenses = [];
    };
  }, [sectionRef]);
}
