/* ============================================================
   Palier adaptatif : que sacrifier quand les images traînent ?
   D'abord la densité de pixels, puis le nombre de gouttes. Un sacrifice qui
   ne fait rien gagner est rendu, et l'on essaie l'autre. Si aucun n'aide,
   c'est que l'appareil plafonne lui-même (batterie faible, écran à 30 Hz) :
   on garde toute la qualité et on accepte ce rythme.
   ============================================================ */

const SLOW_FRAME_MS = 20;
/** On compte le temps et non les images : une machine lente doit être soulagée plus vite. */
const SLOW_STREAK_MS = 700;
const MIN_SLOW_FRAMES = 5;
/** Un sacrifice utile raccourcit les images d'au moins 15 %. */
const WORTH_IT = 0.85;
const STEP = 0.7;
const MIN_DENSITY = 0.5;
const MIN_BUDGET = 0.12;
/** Durée visée quand on retire des gouttes : on coupe en proportion du retard. */
const TARGET_FRAME_MS = 30;
const HOPELESS_FRAME_MS = 140;

export interface Quality {
  /** Densité de pixels maximale. */
  density: number;
  /** Part du nombre maximal de gouttes, de 0 à 1. */
  budget: number;
}

export type Verdict = Quality | "hopeless" | null;

type Lever = keyof Quality;

/** Rend une fonction à appeler à chaque image. Elle renvoie la nouvelle qualité
 *  quand il faut en changer, "hopeless" quand la scène doit s'effacer. */
export function createPace(initialDensity: number) {
  let quality: Quality = { density: initialDensity, budget: 1 };
  let trial: { lever: Lever; frameMs: number; quality: Quality } | null = null;
  let useless = new Set<Lever>();
  let hasReachedFloor = false;
  let slowLimit = SLOW_FRAME_MS;
  let streakMs = 0;
  let streakFrames = 0;

  function lower(lever: Lever, frameMs: number): Quality {
    if (lever === "density") {
      return { ...quality, density: Math.max(MIN_DENSITY, quality.density * STEP) };
    }
    const cut = Math.min(STEP, Math.max(TARGET_FRAME_MS / frameMs, 0.3));
    return { ...quality, budget: Math.max(MIN_BUDGET, quality.budget * cut) };
  }

  return function pace(deltaMs: number): Verdict {
    /* Un retour d'onglet n'est pas une image lente */
    if (deltaMs > 1000) return null;
    if (deltaMs <= slowLimit) {
      streakMs = 0;
      streakFrames = 0;
      return null;
    }
    streakMs += deltaMs;
    streakFrames += 1;
    if (streakMs < SLOW_STREAK_MS || streakFrames < MIN_SLOW_FRAMES) return null;

    const frameMs = streakMs / streakFrames;
    streakMs = 0;
    streakFrames = 0;

    const hasFailed = trial !== null && frameMs > trial.frameMs * WORTH_IT;
    if (trial && hasFailed) {
      quality = trial.quality;
      useless.add(trial.lever);
    }
    trial = null;

    const lever: Lever | null =
      !useless.has("density") && quality.density > MIN_DENSITY ? "density"
      : !useless.has("budget") && quality.budget > MIN_BUDGET ? "budget"
      : null;
    if (lever) {
      trial = { lever, frameMs, quality };
      quality = lower(lever, frameMs);
      return quality;
    }

    if (frameMs > HOPELESS_FRAME_MS) {
      /* Un essai peut échouer à cause d'un pic passager de la machine. Avant
         d'effacer la scène sous les yeux du visiteur, on tente le plancher. */
      if (hasReachedFloor) return "hopeless";
      hasReachedFloor = true;
      quality = { density: Math.min(quality.density, MIN_DENSITY), budget: MIN_BUDGET };
      return quality;
    }
    /* Rythme accepté. Si la charge monte plus tard, tout pourra être réessayé. */
    slowLimit = frameMs * 1.3;
    useless = new Set();
    return hasFailed ? quality : null;
  };
}
