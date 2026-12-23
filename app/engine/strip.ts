/* ============================================================
   La bande : des lieux bout à bout, une caméra latérale.
   Calcul pur, partagé par le DOM (images de secours) et la scène WebGL :
   les deux se superposent au pixel près, la relève est invisible.
   ============================================================ */

/** Toutes les images d'origine font 3344 × 1882. */
export const PLATE_ASPECT = 3344 / 1882;
/** Le couloir de l'expérience, dans le premier trajet : le seul lieu où la
 *  caméra avance. */
export const CORRIDOR = 1;
/** Point de fuite du couloir, en part de l'image. */
export const VANISHING_POINT = { x: 0.475, y: 0.57 };
/** Arête du mur : elle reste fixe pendant l'avancée, le texte y est posé. */
const WALL_EDGE = { x: 0.56, y: 0.57 };
const MAX_ZOOM = 1;
/** Une fois au bout du couloir, son mur déborde de l'écran : le lieu suivant
 *  en recouvre cette part, pour raccourcir le passage dans le noir. */
const WALL_OVERLAP = 0.3;

export interface PlateRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface StripView {
  width: number;
  height: number;
  /** Cadrage horizontal de chaque lieu, comme object-position (0 à 1). */
  focus: readonly number[];
  /** Position dans la bande : 0, 1, 2, et entre deux pendant un trajet. */
  place: number;
  /** Avancée dans le couloir, de 0 à 1. */
  depth: number;
  isNarrow: boolean;
  /** Lieu où la caméra avance, s'il y en a un. */
  corridor?: number;
  /** Part de l'image précédente que chaque lieu recouvre. Deux murs sombres
   *  mis bout à bout feraient sinon un écran vide au milieu du passage. */
  overlaps?: readonly number[];
}

const mix = (from: number, to: number, ratio: number) => from + (to - from) * ratio;

export function layoutStrip({
  width, height, focus, place, depth, isNarrow, corridor = CORRIDOR, overlaps = [],
}: StripView): PlateRect[] {
  const plateWidth = Math.max(width, height * PLATE_ASPECT);
  const plateHeight = plateWidth / PLATE_ASPECT;
  const spare = plateWidth - width;
  const y = (height - plateHeight) / 2;
  const zoom = 1 + MAX_ZOOM * depth;

  let edge = 0;
  const overlap = isNarrow ? 0 : WALL_OVERLAP * depth * plateWidth;
  const lefts = focus.map((_, index) => {
    if (index === corridor + 1) edge -= overlap;
    edge -= (overlaps[index] ?? 0) * plateWidth;
    const left = edge;
    edge += index === corridor ? plateWidth * zoom : plateWidth;
    return left;
  });
  const anchor = isNarrow ? VANISHING_POINT : WALL_EDGE;
  /* L'ancre garde sa place à l'écran, quel que soit le grossissement */
  const cameras = focus.map((share, index) =>
    lefts[index] + spare * share + (index === corridor ? anchor.x * plateWidth * (zoom - 1) : 0),
  );

  const index = Math.min(Math.max(Math.floor(place), 0), focus.length - 1);
  const next = Math.min(index + 1, focus.length - 1);
  const camera = mix(cameras[index], cameras[next], place - index);

  return focus.map((_, plate) => {
    const scale = plate === corridor ? zoom : 1;
    return {
      x: lefts[plate] - camera,
      y: plate === corridor ? y + anchor.y * plateHeight * (1 - scale) : y,
      width: plateWidth * scale,
      height: plateHeight * scale,
    };
  });
}

/** Départ et arrivée amortis, sans dépasser. */
export function ease(ratio: number): number {
  const t = Math.min(Math.max(ratio, 0), 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/** Lieu affiché selon la hauteur, dans l'écran, du sommet des sections suivantes. */
export function placeFrom(nextTops: readonly number[], screenHeight: number): number {
  return nextTops.reduce(
    (place, top) => place + ease((screenHeight - top) / (screenHeight * 0.86)),
    0,
  );
}

/** Marquer l'arrêt : on avance entre deux missions, on s'arrête devant chacune. */
export function pauseAt(step: number): number {
  const whole = Math.floor(step);
  return whole + ease((step - whole - 0.22) / 0.56);
}

/** Étape lue, fractionnaire : -1 avant la première, 0 quand elle est au centre. */
export function stepFrom(centers: readonly number[], line: number): number {
  if (!centers.length) return -1;
  if (line <= centers[0]) {
    const reach = centers.length > 1 ? centers[1] - centers[0] : 1;
    return Math.max(-1, (line - centers[0]) / reach);
  }
  for (let i = 0; i < centers.length - 1; i++) {
    if (line < centers[i + 1]) return i + (line - centers[i]) / (centers[i + 1] - centers[i]);
  }
  return centers.length - 1;
}
