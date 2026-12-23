import { onTick } from "./clock";
import { journey } from "./journey";

/* ============================================================
   L'allumage : la ville s'éclaire au rythme du vrai chargement.
   Une seule fois par visiteur, 2,6 s au plus depuis le premier rendu,
   passable par clic, touche ou défilement.
   ============================================================ */

/** Classe posée par le script d'en-tête avant le premier rendu. */
export const IGNITION_CLASS = "allumage";
/** Clé historique, conservée : un visiteur déjà venu ne revoit rien. */
export const VISITED_KEY = "visited";

const CEILING_S = 2.6;
const SHORTEST_S = 0.5;
const COMFORTABLE_S = 1.9;
/** Part de l'allumage à partir de laquelle le texte tombe en place. */
const TEXT_CUE = 0.3;

interface IgnitionOptions {
  /** Ce qu'on attend réellement : polices, image, scène. */
  tasks: Promise<unknown>[];
  onTextCue: () => void;
  onProgress: (percent: number) => void;
  onDone: () => void;
}

function secondsSinceFirstPaint(): number {
  const paint = performance.getEntriesByName?.("first-contentful-paint")[0];
  return paint ? (performance.now() - paint.startTime) / 1000 : 0;
}

export function rememberVisit() {
  try {
    localStorage.setItem(VISITED_KEY, "true");
  } catch {
    /* Stockage refusé (navigation privée) : l'allumage rejouera, sans gravité */
  }
}

export function ignite({ tasks, onTextCue, onProgress, onDone }: IgnitionOptions) {
  const allowance = Math.max(SHORTEST_S, CEILING_S - secondsSinceFirstPaint());
  const shortest = Math.min(COMFORTABLE_S, allowance);

  let doneCount = 0;
  tasks.forEach((task) => {
    const settle = () => { doneCount += 1; };
    task.then(settle, settle);
  });

  let elapsed = 0;
  let level = 0;
  let isSkipped = false;
  let hasCued = false;
  journey.exposure = 0;

  const removeTick = onTick((_time, deltaMs) => {
    const delta = Math.min(deltaMs, 100) / 1000;
    elapsed += delta;
    const real = tasks.length ? doneCount / tasks.length : 1;
    const paced = elapsed / shortest;

    /* Vitesse plafonnée : même si tout est déjà en cache, on voit la ville s'éclairer */
    const speed = isSkipped ? 4 : 1.6 / shortest;
    /* Part assez tôt pour que la ville soit entièrement allumée au plafond,
       et non pour commencer à finir à ce moment-là. */
    const mustFinish = elapsed >= allowance - (1 - level) / speed;
    const goal = isSkipped || mustFinish ? 1 : Math.min(paced, 0.12 + real * 0.88);
    level = Math.min(1, Math.max(level, Math.min(goal, level + speed * delta)));
    journey.exposure = level;
    onProgress(Math.round(level * 100));

    if (!hasCued && level >= TEXT_CUE) {
      hasCued = true;
      onTextCue();
    }
    if (level >= 1) stop(true);
  });

  const skip = () => { isSkipped = true; };
  const events = ["pointerdown", "keydown", "wheel", "touchmove"] as const;
  events.forEach((name) => window.addEventListener(name, skip, { passive: true }));

  function stop(isComplete: boolean) {
    removeTick();
    events.forEach((name) => window.removeEventListener(name, skip));
    if (!isComplete) return;
    rememberVisit();
    onDone();
  }

  return () => stop(false);
}
