import { Texture } from "ogl";
import { finale } from "../engine/journey";
import { smooth, type RideScene } from "../engine/ride";
import { drawText } from "./obstacles";
import { DROP_COUNT, ROOFTOP_SHADER, rooftopUniforms } from "./rooftop";
import { createTripScene } from "./trip";

/** Proximité des trois sujets de la passerelle : la silhouette, les lampes, la ville. */
const DISTANCES = [0.92, 0.34, 0];
/** Durée de vie d’une onde, en secondes. */
const WAKE_LIFE_S = 3.2;

interface Drop { x: number; y: number; age: number; force: number }

/** Dernier trajet : objectifs, contact, pied de page. */
export async function createFinaleScene(parts: RideScene, footer: HTMLElement) {
  const name = footer.querySelector<HTMLElement>("[data-sign-name]")!;
  await document.fonts.ready;

  let sign: Texture | null = null;
  let box = { top: 0, height: 1 };
  const drops: Drop[] = [];
  let focus = DISTANCES[0];

  /** Dessine le nom tel qu'il est affiché, pour que l'eau le renvoie à l'identique. */
  function drawSign() {
    const rect = name.getBoundingClientRect();
    if (!sign || !rect.width) return;
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(rect.width);
    canvas.height = Math.ceil(rect.height * 1.4);
    const context = canvas.getContext("2d");
    if (!context) return;
    const lines = drawText(context, name, rect);
    /* Rien sous la ligne de base : c'est là que l'eau commence */
    const baseline = Math.round(lines[0]?.baseline ?? rect.height);
    const cut = document.createElement("canvas");
    cut.width = canvas.width;
    cut.height = baseline;
    cut.getContext("2d")!.drawImage(canvas, 0, 0);
    box = { top: 0, height: baseline };
    sign.image = cut;
    sign.needsUpdate = true;
  }

  function addDrop(event: PointerEvent) {
    const last = drops.at(-1);
    const isPress = event.type === "pointerdown";
    if (!isPress && last && last.age < 0.16) return;
    if (!isPress && last && Math.hypot(last.x - event.clientX, last.y - event.clientY) < 46) return;
    drops.push({ x: event.clientX, y: event.clientY, age: 0, force: isPress ? 1 : 0.42 });
    if (drops.length > DROP_COUNT) drops.shift();
  }

  const scene = await createTripScene({
    ...parts,
    name: "finale",
    state: finale,
    priority: 3,
    shader: ROOFTOP_SHADER,
    uniforms(gl) {
      sign = new Texture(gl, { width: 1, height: 1, flipY: false, minFilter: gl.LINEAR_MIPMAP_LINEAR, generateMipmaps: true });
      return rooftopUniforms(sign);
    },
    onAttach: drawSign,
    animate(uniforms, seconds) {
      const step = Math.min(Math.floor(finale.horizon), 1);
      const wanted = DISTANCES[step] + (DISTANCES[step + 1] - DISTANCES[step]) * (finale.horizon - step);
      focus += (wanted - focus) * (1 - Math.exp(-seconds * 4.5));
      uniforms.uFocus.value = focus;
      /* Le diaphragme s'ouvre à l'arrivée sur la passerelle et se referme au départ */
      uniforms.uAperture.value = smooth(0.55, 0.95, finale.place) * (1 - smooth(1.2, 1.7, finale.place));
      uniforms.uPower.value = finale.power;
      uniforms.uReach.value = finale.reach;
      uniforms.uBeam.value = finale.beam;
      uniforms.uSink.value = finale.sink;

      const flat = uniforms.uDrops.value as number[];
      flat.fill(0);
      while (drops.length && drops[0].age > WAKE_LIFE_S) drops.shift();
      drops.forEach((drop, index) => {
        drop.age += seconds;
        flat.splice(index * 4, 4, drop.x, drop.y, drop.age, drop.force);
      });
      if (finale.sink <= 0) return;
      const rect = name.getBoundingClientRect();
      uniforms.uSign.value = [rect.left, rect.top + box.top, rect.width, box.height];
    },
  });
  if (!scene) return null;

  footer.addEventListener("pointermove", addDrop, { passive: true });
  footer.addEventListener("pointerdown", addDrop, { passive: true });
  return {
    destroy() {
      footer.removeEventListener("pointermove", addDrop);
      footer.removeEventListener("pointerdown", addDrop);
      scene.destroy();
    },
  };
}
