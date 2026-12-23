import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PLACES } from "../lib/places";
import { NAV_OFFSET, registerPlugins } from "./clock";

/** Part de l'écran à partir de laquelle un lieu devient le lieu courant. */
const ARRIVAL_LINE = 0.5;

/** Suit la position dans le trajet : 0 = accueil, 9 = contact, et entre deux.
 *  -1 hors du trajet.
 *  Les sommets sont mesurés une fois par mise en page, jamais au défilement. */
export function watchPosition(onChange: (position: number, needsShelter: boolean) => void) {
  registerPlugins();
  let tops: number[] = [];
  /** Défilement à partir duquel le premier texte de la page touche la barre. */
  let shelterFrom = Infinity;

  function measure() {
    tops = PLACES.map(({ id }) => {
      const element = document.getElementById(id);
      return element ? element.getBoundingClientRect().top + window.scrollY : Infinity;
    });
    const title = document.querySelector("h1");
    const titleTop = title ? title.getBoundingClientRect().top + window.scrollY : Infinity;
    shelterFrom = Math.min(titleTop, tops[1]) - NAV_OFFSET;
  }

  function report(scroll: number) {
    /* Page 404 : aucun de ces lieux n'existe ici */
    if (!tops.some(Number.isFinite)) {
      onChange(-1, true);
      return;
    }
    const line = scroll + window.innerHeight * ARRIVAL_LINE;
    let index = 0;
    while (index < tops.length - 1 && tops[index + 1] <= line) index += 1;
    const next = tops[index + 1];
    const length = next - tops[index];
    const progress = Number.isFinite(length) && length > 0 ? (line - tops[index]) / length : 0;
    onChange(index + Math.min(Math.max(progress, 0), 0.999), scroll > shelterFrom);
  }

  measure();
  const trigger = ScrollTrigger.create({
    start: 0,
    end: "max",
    onUpdate: (self) => report(self.scroll()),
    onRefresh: (self) => {
      measure();
      report(self.scroll());
    },
  });

  /* Des sections arrivent en différé (contact) : la page change de hauteur */
  let timer: ReturnType<typeof setTimeout>;
  const observer = new ResizeObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(() => ScrollTrigger.refresh(), 200);
  });
  observer.observe(document.body);
  report(window.scrollY);

  return () => {
    clearTimeout(timer);
    observer.disconnect();
    trigger.kill();
  };
}
