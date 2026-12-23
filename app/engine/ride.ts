import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { registerPlugins } from "./clock";
import { dropTextOnArrival } from "./fall";
import type { TripState } from "./journey";
import { layoutStrip, PLATE_ASPECT, placeFrom, type PlateRect } from "./strip";

/* ============================================================
   La conduite d'un trajet : un cadre collant, des images bout à bout,
   une caméra latérale que le défilement fait avancer. Les deux trajets
   de la page s'en servent ; chacun y ajoute ce qui lui est propre.
   ============================================================ */

export const NARROW = "(max-width: 899px), (max-aspect-ratio: 1/1)";
/** Aux deux bouts d'un trajet, les effets s'effacent sur cette part d'écran. */
const SETTLE = 0.3;

export interface RideShot {
  src: string;
  mask: string;
  /** Cadrage horizontal de l'image, comme object-position. */
  focus: { wide: number; narrow: number };
  /** Part de l'image précédente que celle-ci recouvre. */
  overlap?: number;
}

export interface RideView {
  width: number;
  height: number;
  screen: number;
  scroll: number;
  place: number;
  isNarrow: boolean;
  isStill: boolean;
  rects: PlateRect[];
  /** Écrans parcourus depuis le relais vers le trajet suivant. */
  leaving: number;
}

export interface RideScene {
  slot: HTMLElement;
  /** Les images déjà affichées, dans l'ordre de la bande. */
  images: HTMLImageElement[];
  maskSrcs: string[];
  /** Cadrage courant, calculé une seule fois par image pour le DOM et la scène. */
  readRects: () => PlateRect[];
  onFailure: () => void;
}

type RideMeasure = Omit<RideView, "rects" | "leaving">;

interface RideOptions {
  wrapper: HTMLElement;
  shots: readonly RideShot[];
  state: TripState;
  /** Lieu où la caméra avance, s'il y en a un. */
  corridor?: number;
  /** Vrai si le trajet suivant, juste après dans la page, prend la suite à l'image près. */
  handsOver?: boolean;
  /** Sur petit écran, la caméra attend cette part d'écran avant de repartir :
   *  le dernier texte garde son image pendant qu'on le lit. */
  narrowDelay?: number;
  onMeasure?: (view: RideMeasure, topOf: (element: Element) => number) => void;
  /** Avant le cadrage. Rend l'avancée dans le couloir, de 0 à 1. */
  onAdvance?: (view: RideMeasure) => number;
  /** Dernière retouche des cadres, commune au DOM et à la scène. */
  onFrame?: (rects: PlateRect[], view: RideMeasure) => PlateRect[];
  onReport?: (view: RideView) => void;
  loadScene: (parts: RideScene) => Promise<{ destroy: () => void } | null>;
}

export const clamp = (value: number) => Math.min(Math.max(value, 0), 1);
export const smooth = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

export function startRide(options: RideOptions): () => void {
  const { wrapper, shots, state } = options;
  registerPlugins();

  const frame = wrapper.querySelector<HTMLElement>(".voyage__frame")!;
  const plates = [...wrapper.querySelectorAll<HTMLElement>("[data-plate]")];
  const sections = [...wrapper.querySelectorAll<HTMLElement>(":scope > section")];
  /* Une image de plus que de sections : la première est celle du trajet précédent */
  const arrivals = sections.slice(sections.length - (shots.length - 1));
  const narrowQuery = window.matchMedia(NARROW);
  const isStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let top = 0;
  let bottom = 0;
  let sectionTops: number[] = [];
  let rects: PlateRect[] = [];
  const view = { width: 1, height: 1, screen: 1, scroll: 0, place: 0, isNarrow: false, isStill };

  function measure() {
    const scroll = window.scrollY;
    const topOf = (element: Element) => element.getBoundingClientRect().top + scroll;
    Object.assign(view, {
      width: frame.offsetWidth, height: frame.offsetHeight, screen: window.innerHeight, isNarrow: narrowQuery.matches,
    });
    top = topOf(wrapper);
    bottom = options.handsOver ? topOf(wrapper.nextElementSibling!) : top + wrapper.offsetHeight;
    /* Au relais, la caméra n'a pas encore bougé : jamais d'arrivée avant un écran */
    const delay = view.isNarrow ? (options.narrowDelay ?? 0) * view.screen : 0;
    sectionTops = arrivals.map((section) => Math.max(topOf(section) + delay, top + view.screen));
    options.onMeasure?.(view, topOf);
    gsap.set(plates, { width: Math.max(view.width, view.height * PLATE_ASPECT) });
  }

  function report(scroll: number) {
    const place = placeFrom(sectionTops.map((value) => value - scroll), view.screen);
    view.scroll = scroll;
    view.place = isStill ? Math.round(place) : place;
    state.place = view.place;
    state.isCovering = scroll >= top - 1 && scroll < bottom;
    const reach = view.screen * SETTLE;
    state.approach = Math.min(clamp((scroll - top) / reach), options.handsOver ? clamp((bottom - scroll) / reach) : 1);
    wrapper.toggleAttribute("data-covering", state.isCovering);

    rects = layoutStrip({
      width: view.width, height: view.height, place: view.place, isNarrow: view.isNarrow,
      focus: shots.map(({ focus }) => (view.isNarrow ? focus.narrow : focus.wide)),
      overlaps: shots.map(({ overlap = 0 }) => overlap),
      corridor: options.corridor ?? -1,
      depth: options.onAdvance?.(view) ?? 0,
    });
    rects = options.onFrame?.(rects, view) ?? rects;
    rects.forEach((rect, index) => {
      const isVisible = rect.x < view.width && rect.x + rect.width > 0;
      gsap.set(plates[index], {
        x: rect.x, y: rect.y, scale: rect.width / plates[index].offsetWidth || 1,
        autoAlpha: isVisible ? 1 : 0,
      });
    });
    options.onReport?.({ ...view, rects, leaving: (scroll - bottom) / view.screen });
  }

  measure();
  report(window.scrollY);
  const trigger = ScrollTrigger.create({
    start: 0,
    end: "max",
    onUpdate: (self) => report(self.scroll()),
    onRefresh: (self) => {
      measure();
      report(self.scroll());
    },
  });

  const context = gsap.context(() => {
    if (!isStill) dropTextOnArrival(wrapper);
  }, wrapper);

  /* ── Scène WebGL : demandée quand le trajet approche ── */
  let isAlive = true;
  let scene: { destroy: () => void } | null = null;
  const fallBack = () => {
    scene?.destroy();
    scene = null;
  };
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    options.loadScene({
      slot: wrapper.querySelector<HTMLElement>("[data-voyage-slot]")!,
      images: plates.map((plate) => plate.querySelector("img")!),
      maskSrcs: shots.map(({ mask }) => mask),
      readRects: () => rects,
      onFailure: fallBack,
    })
      .then((created) => {
        if (isAlive) scene = created;
        else created?.destroy();
      })
      /* Sans WebGL2 ou réseau coupé : les images de la bande suffisent */
      .catch(fallBack);
  }, { rootMargin: "60% 0px" });
  if (!isStill && !connection?.saveData) observer.observe(wrapper);

  return () => {
    isAlive = false;
    observer.disconnect();
    trigger.kill();
    context.revert();
    scene?.destroy();
    Object.assign(state, { place: 0, approach: 0, isCovering: false });
  };
}
