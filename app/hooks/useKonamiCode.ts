"use client";

import { useEffect } from "react";

const KONAMI_SEQUENCE = [
  "ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a",
];

/** Appelle `onActivate` quand la séquence ↑↑↓↓←→←→BA est tapée. */
export function useKonamiCode(onActivate: () => void) {
  useEffect(() => {
    let typed: string[] = [];
    const handleKeyDown = ({ key }: KeyboardEvent) => {
      typed = [...typed, key.length === 1 ? key.toLowerCase() : key].slice(-KONAMI_SEQUENCE.length);
      if (typed.join() !== KONAMI_SEQUENCE.join()) return;
      typed = [];
      onActivate();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onActivate]);
}
