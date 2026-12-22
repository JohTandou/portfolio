import { voyage } from "../engine/journey";
import type { RideScene } from "../engine/ride";
import { createGlass } from "./glass";
import { createTripScene } from "./trip";

/* Premier trajet : identité, expérience, missions. Il passe devant le hero
   dès qu'il remplit l'écran. */
export function createVoyageScene(parts: RideScene) {
  return createTripScene({
    ...parts,
    name: "voyage",
    state: voyage,
    priority: 1,
    build: createGlass,
    animate(uniforms) {
      uniforms.uStep.value = voyage.step;
    },
  });
}
