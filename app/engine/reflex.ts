/* Le réflexe mesuré : ce que le compteur en dit. Calcul pur, testé. */

export const reflexVerdict = (latency: number): string => {
  if (latency < 220) return "Plus vite que la pluie.";
  if (latency < 320) return "Réflexe de match.";
  if (latency < 480) return "Bien vu, la balle est revenue.";
  return "Renvoyée de justesse. Une autre ?";
};
