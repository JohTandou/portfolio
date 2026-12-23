"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { onTick } from "../engine/clock";
import { createDrums, FIRST_PATTERN, nextHit, STEP_COUNT, STEP_LENGTH, type Hit } from "../engine/drums";
import { passage } from "../engine/journey";

/** On planifie les sons un peu d'avance : le tempo ne dépend pas de l'affichage. */
const LOOKAHEAD = 0.14;

export function useLoop() {
  const [pattern, setPattern] = useState<Hit[]>([...FIRST_PATTERN]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [step, setStep] = useState(-1);
  const patternRef = useRef(pattern);
  const contextRef = useRef<AudioContext | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const toggleStep = useCallback((index: number) => {
    setPattern((current) => {
      const next = current.map((hit, position) => (position === index ? nextHit(hit) : hit));
      patternRef.current = next;
      return next;
    });
  }, []);

  /* Le son ne s'ouvre que sur un clic, et se referme quand on s'en va */
  const togglePlay = useCallback(() => {
    contextRef.current ??= new AudioContext();
    void contextRef.current.resume();
    setIsPlaying((current) => !current);
  }, []);

  useEffect(() => {
    const context = contextRef.current;
    if (!isPlaying || !context) return;
    const drums = createDrums(context);
    const queue: { step: number; time: number }[] = [];
    let upcoming = 0;
    let nextTime = context.currentTime + 0.06;

    const removeTick = onTick(() => {
      /* Onglet resté en arrière-plan : on reprend au présent, sans rattraper */
      if (nextTime < context.currentTime - STEP_LENGTH) nextTime = context.currentTime;
      while (nextTime < context.currentTime + LOOKAHEAD) {
        drums.play(patternRef.current[upcoming], upcoming, nextTime);
        queue.push({ step: upcoming, time: nextTime });
        upcoming = (upcoming + 1) % STEP_COUNT;
        nextTime += STEP_LENGTH;
      }
      while (queue.length && queue[0].time <= context.currentTime) {
        const heard = queue.shift()!;
        setStep(heard.step);
        /* La rue bat avec la boucle */
        if (patternRef.current[heard.step]) passage.beat = patternRef.current[heard.step] === 1 ? 1 : 0.6;
      }
    });
    const visibility = new IntersectionObserver(([entry]) => !entry.isIntersecting && setIsPlaying(false));
    if (stageRef.current) visibility.observe(stageRef.current);
    return () => {
      removeTick();
      visibility.disconnect();
      setStep(-1);
      void context.suspend();
    };
  }, [isPlaying]);

  useEffect(() => () => { void contextRef.current?.close(); }, []);

  return { stageRef, pattern, isPlaying, step, toggleStep, togglePlay };
}
