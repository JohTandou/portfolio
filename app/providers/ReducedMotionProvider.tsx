"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";

/* Contexte pour la préférence de réduction des mouvements */
interface ReducedMotionContextValue {
  isReducedMotion: boolean;
  toggleReducedMotion: () => void;
}

const ReducedMotionContext = createContext<ReducedMotionContextValue>({
  isReducedMotion: false,
  toggleReducedMotion: () => {},
});

export function useReducedMotion() {
  return useContext(ReducedMotionContext);
}

export function ReducedMotionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isReducedMotion, setIsReducedMotion] = useState(false);

  /* Suit la préférence du système, y compris si elle change en cours de visite */
  useEffect(() => {
    /* Reste d'un ancien bouton : cette clé ne doit plus rien décider */
    localStorage.removeItem("reduced-motion");
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setIsReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  /* Synchronisation de la classe CSS .reduced-motion sur <html> */
  useEffect(() => {
    if (isReducedMotion) {
      document.documentElement.classList.add("reduced-motion");
    } else {
      document.documentElement.classList.remove("reduced-motion");
    }
  }, [isReducedMotion]);

  const toggleReducedMotion = useCallback(() => {
    /* Conservé pour les composants existants : seul le système décide */
  }, []);

  return (
    <ReducedMotionContext.Provider
      value={{ isReducedMotion, toggleReducedMotion }}
    >
      {children}
    </ReducedMotionContext.Provider>
  );
}
