import { passage } from "../engine/journey";
import { smooth, type RideScene } from "../engine/ride";
import { DISTRICT_SHADER, districtUniforms } from "./district";
import { createTripScene } from "./trip";

/** Place de la rue dans la bande : c'est là que les viseurs font le point. */
const STREET = 4;

/* Second trajet : équipe, outils, langues, intérêts. Il reprend l'image où le
   premier s'arrête, d'où sa priorité plus haute au moment du relais. */
export function createPassageScene(parts: RideScene) {
  return createTripScene({
    ...parts,
    name: "passage",
    state: passage,
    priority: 2,
    shader: DISTRICT_SHADER,
    uniforms: districtUniforms,
    animate(uniforms, seconds) {
      passage.signal = Math.max(0, passage.signal - seconds / 1.3);
      passage.beat *= Math.exp(-seconds * 7);
      uniforms.uSpeech.value = passage.speech;
      uniforms.uSignal.value = passage.signal;
      uniforms.uBeat.value = passage.beat;
      const lenses = uniforms.uLenses.value as number[];
      lenses.fill(0);
      passage.lenses.forEach(({ x, y, width, height }, index) => {
        lenses.splice(index * 4, 4, x, y - window.scrollY, width, height);
      });
      uniforms.uFocus.value = passage.lenses.length ? smooth(STREET - 0.75, STREET, passage.place) : 0;
    },
  });
}
