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
  /** Lampe torche de la page 404, de 0 à 1. */
  torch: 0,
  /** Ce que la scène dessine et mesure réellement, jamais un chiffre décoratif. */
  measured: { drops: 0, fps: 0 },
};

/** Ce que tout trajet (cadre collant, caméra latérale) dit à sa scène. */
export interface TripState {
  /** Position dans la bande des lieux, fractionnaire pendant un trajet. */
  place: number;
  /** Part des effets vivants permise ici : 0 aux deux bouts du trajet, là où
   *  la scène passe le relais et doit se confondre avec l'image. */
  approach: number;
  /** Le cadre collant remplit l'écran : la scène lui revient. */
  isCovering: boolean;
}

/** Premier trajet : identité, expérience, missions. */
export const voyage: TripState & { step: number } = {
  place: 0,
  approach: 0,
  isCovering: false,
  /** Mission lue dans le couloir : -1 avant la première. */
  step: -1,
};

/** Second trajet : équipe, outils, langues, intérêts. Il part de l'atelier où
 *  le premier s'arrête. */
export const passage: TripState & {
  speech: number;
  signal: number;
  beat: number;
  lenses: { x: number; y: number; width: number; height: number }[];
} = {
  place: 0,
  approach: 0,
  isCovering: false,
  /** Prise de parole en cours : -1 avant la première. */
  speech: -1,
  /** Un outil vient d'être choisi : 1, puis retombe à 0. */
  signal: 0,
  /** Temps fort de la boucle : 1, puis retombe à 0. */
  beat: 0,
  /** Les trois viseurs, en pixels dans la page. */
  lenses: [],
};

/** Dernier trajet : objectifs, contact, pied de page. Il part de la rue où le
 *  deuxième s'arrête. */
export const finale: TripState & {
  horizon: number;
  power: [number, number, number, number];
  reach: number;
  beam: number;
  sink: number;
} = {
  place: 0,
  approach: 0,
  isCovering: false,
  /** Distance de mise au point : 0 la silhouette, 1 les lampes, 2 la ville. */
  horizon: 0,
  /** Socle et anneaux de l'antenne, un par champ obligatoire, de 0 à 1. */
  power: [0, 0, 0, 0],
  /** Rayon de l'abri autour de l'antenne, en hauteurs d'image. */
  reach: 0,
  /** Émission du message : 0 avant, 1 une fois le faisceau parti. */
  beam: 0,
  /** La caméra s'abaisse vers le sol mouillé, de 0 à 1. */
  sink: 0,
};

/** Course de chaque plan pendant le travelling. La silhouette reste solidaire de
 *  la ville, puisqu'elle y est peinte ; le nom file plus vite et passe derrière
 *  elle. Ville : part de la largeur de l'image. Nom : part de l'écran. */
export const PAN_SPEED = { city: 0.56, name: 1.12 };
