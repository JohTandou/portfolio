/* ============================================================
   Le pilote : une seule source pour tout ce qui porte le concept.
   Les animations écrivent ici, la scène WebGL et les compteurs lisent.
   Simple objet mutable, sans état React : il change 60 fois par seconde.
   ============================================================ */

export const journey = {
  /** 0 : ville éteinte. 1 : toutes les fenêtres allumées. */
  exposure: 1,
  /** Présence de la pluie, de 0 (sec) à 1. */
  rain: 0,
  /** 0 : pluie calme. 1 : charge maximale. */
  charge: 0,
  /** 1 : la pluie est retenue en plein vol. 0 : elle tombe. */
  hold: 0,
  /** Élan de la pluie quand on la relâche. */
  surge: 0,
  /** Avancée du travelling de sortie du hero, de 0 à 1. */
  pan: 0,
  /** Éclair, de 0 à 1. */
  flash: 0,
  /** Ce que la scène dessine et mesure réellement, jamais un chiffre décoratif. */
  measured: { drops: 0, fps: 0 },
};

/** Le trajet qui suit le hero : identité, expérience, missions. */
export const voyage = {
  /** Position dans la bande des lieux, fractionnaire pendant un trajet. */
  place: 0,
  /** Mission lue dans le couloir : -1 avant la première. */
  step: -1,
  /** Avancée depuis le hero : 0 à l'arrivée du cadre, 1 un tiers d'écran plus loin. */
  approach: 0,
  /** Le cadre collant remplit l'écran : la scène lui revient. */
  isCovering: false,
};

/** Course de chaque plan pendant le travelling. La silhouette reste solidaire de
 *  la ville, puisqu'elle y est peinte ; le nom file plus vite et passe derrière
 *  elle. Ville : part de la largeur de l'image. Nom : part de l'écran. */
export const PAN_SPEED = { city: 0.56, name: 1.12 };
