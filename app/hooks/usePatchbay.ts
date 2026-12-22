"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, type RefObject } from "react";
import { onTick, registerPlugins } from "../engine/clock";
import { FALL } from "../engine/easing";
import type { Cable } from "../lib/wiring";

/* ============================================================
   Des câbles qui pendent vraiment.
   Chaque câble est la même parabole unité, déformée par une matrice :
   deux prises et un creux suffisent à le placer. Le creux est un ressort,
   on peut donc le tendre (câble choisi) ou le pincer (curseur qui passe).
   ============================================================ */

interface Strand {
  element: SVGGElement;
  spark: SVGCircleElement | null;
  from: { x: number; y: number };
  to: { x: number; y: number };
  sag: number;
  speed: number;
  slack: number;
  phase: number;
  /** Hauteur dont le câble doit encore tomber. */
  height: number;
}

const STIFFNESS = 150;
const DAMPING = 8;
/** Au repos, un câble tendu garde ce creux. */
const TAUT = 6;

export function usePatchbay(boardRef: RefObject<HTMLDivElement | null>, cables: readonly Cable[]) {
  useEffect(() => {
    const board = boardRef.current;
    if (!board) return;
    registerPlugins();
    const isStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const strands: Strand[] = [...board.querySelectorAll<SVGGElement>("[data-cable]")].map((element, index) => ({
      element,
      spark: board.querySelector<SVGCircleElement>(`[data-spark="${index}"]`),
      from: { x: 0, y: 0 }, to: { x: 0, y: 0 },
      sag: 0, speed: 0, slack: 0,
      /* Nombre d'or : des câbles voisins ne se balancent jamais ensemble */
      phase: (index * 0.618) % 1,
      height: 0,
    }));

    function draw(strand: Strand) {
      const { from, to, height, element } = strand;
      element.setAttribute("transform",
        `matrix(${to.x - from.x} ${to.y - from.y} 0 ${strand.sag * 2} ${from.x} ${from.y - height})`);
    }

    function measure() {
      const origin = board!.getBoundingClientRect();
      if (!origin.width) return;
      const plugs = new Map<string, { x: number; y: number }>();
      board!.querySelectorAll<HTMLElement>("[data-jack]").forEach((jack) => {
        const box = jack.getBoundingClientRect();
        plugs.set(jack.dataset.jack!, { x: box.left + box.width / 2 - origin.left, y: box.top + box.height / 2 - origin.top });
      });
      strands.forEach((strand, index) => {
        const { tool, project } = cables[index];
        strand.from = plugs.get(`tool-${tool}`) ?? strand.from;
        strand.to = plugs.get(`project-${project}`) ?? strand.to;
        strand.slack = origin.width * (0.035 + strand.phase * 0.055);
        if (!strand.sag) strand.sag = strand.slack;
        draw(strand);
      });
    }

    measure();
    const layout = new ResizeObserver(measure);
    layout.observe(board);
    if (isStill) return () => layout.disconnect();

    let isNear = false;
    const visibility = new IntersectionObserver(([entry]) => { isNear = entry.isIntersecting; });
    visibility.observe(board);

    /* Les câbles tombent du plafond et se branchent, un par un */
    const context = gsap.context(() => {
      strands.forEach((strand) => { strand.height = window.innerHeight * 1.2; });
      const cords = board.querySelector("svg");
      gsap.set(cords, { autoAlpha: 0 });
      ScrollTrigger.create({
        trigger: board,
        start: "top 62%",
        once: true,
        onEnter() {
          gsap.set(cords, { autoAlpha: 1 });
          gsap.to(strands, { height: 0, duration: 0.95, stagger: 0.022, ease: FALL, onComplete: measure });
        },
      });
    }, board);

    const removeTick = onTick((time, deltaMs) => {
      if (!isNear) return;
      const step = Math.min(deltaMs, 32) / 1000;
      strands.forEach((strand) => {
        const state = strand.element.dataset.state;
        const isLit = state === "lit";
        const rest = isLit ? TAUT : strand.slack + Math.sin(time * 0.8 + strand.phase * 20) * 5;
        strand.speed += ((rest - strand.sag) * STIFFNESS - strand.speed * DAMPING) * step;
        strand.sag += strand.speed * step;
        draw(strand);
        if (!strand.spark || !isLit) return;
        /* Le signal va de l'outil au projet */
        const t = (time * 0.42 + strand.phase) % 1;
        const x = strand.from.x + (strand.to.x - strand.from.x) * t;
        const y = strand.from.y + (strand.to.y - strand.from.y) * t + strand.sag * 4 * t * (1 - t) - strand.height;
        strand.spark.setAttribute("transform", `translate(${x} ${y})`);
      });
    });

    /* Le curseur pince les câbles qu'il traverse, comme des cordes */
    let last: { x: number; y: number } | null = null;
    function handlePointerMove(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      const origin = board!.getBoundingClientRect();
      const now = { x: event.clientX - origin.left, y: event.clientY - origin.top };
      const before = last ?? now;
      last = now;
      strands.forEach((strand) => {
        const { from, to, sag } = strand;
        const depthAt = ({ x }: { x: number }) => {
          const t = (x - from.x) / (to.x - from.x);
          return t <= 0 || t >= 1 ? null : from.y + (to.y - from.y) * t + sag * 4 * t * (1 - t);
        };
        const lineBefore = depthAt(before);
        const lineNow = depthAt(now);
        if (lineBefore === null || lineNow === null) return;
        const side = before.y - lineBefore;
        if (side * (now.y - lineNow) >= 0) return;
        strand.speed -= Math.sign(side) * Math.min(Math.abs(now.y - before.y) * 14 + 60, 420);
      });
    }
    function handlePointerLeave() { last = null; }
    board.addEventListener("pointermove", handlePointerMove, { passive: true });
    board.addEventListener("pointerleave", handlePointerLeave);

    return () => {
      layout.disconnect();
      visibility.disconnect();
      context.revert();
      removeTick();
      board.removeEventListener("pointermove", handlePointerMove);
      board.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, [boardRef, cables]);
}
