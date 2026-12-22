import { Texture } from "ogl";
import { voyage } from "../engine/journey";
import type { PlateRect } from "../engine/strip";
import { createGlass } from "./glass";
import { loadImage, openRig, type Tenant } from "./rig";

/* La scène du trajet, second locataire du canvas (voir rig.ts). */

export interface VoyageParts {
  slot: HTMLElement;
  /** Les images déjà affichées, dans l'ordre de la bande. */
  images: HTMLImageElement[];
  maskSrcs: string[];
  /** Cadrage courant, calculé une seule fois par image pour le DOM et la scène. */
  readRects: () => PlateRect[];
  onFailure: () => void;
}

const MAX_DENSITY = { wide: 1.75, narrow: 1.5 };
const NARROW = "(max-width: 899px), (max-aspect-ratio: 1/1)";

export async function createVoyageScene(parts: VoyageParts): Promise<{ destroy: () => void } | null> {
  const [plates, masks] = await Promise.all([
    Promise.all(parts.images.map((image) => image.decode().then(() => loadImage(image.currentSrc || image.src)))),
    Promise.all(parts.maskSrcs.map(loadImage)),
  ]);
  const rig = openRig();
  if (!rig) return null;
  const { renderer, gl } = rig;

  const glass = createGlass(
    gl,
    plates.map((image) => new Texture(gl, {
      image, flipY: false, minFilter: gl.LINEAR_MIPMAP_LINEAR, generateMipmaps: true,
    })),
    masks.map((image) => new Texture(gl, { image, flipY: false, minFilter: gl.LINEAR, generateMipmaps: false })),
  );
  const { uniforms } = glass.program;
  const narrowQuery = window.matchMedia(NARROW);

  let width = 1;
  let height = 1;
  function attach() {
    width = parts.slot.offsetWidth;
    height = parts.slot.offsetHeight;
    renderer.setSize(width, height);
    uniforms.uResolution.value = [width, height];
    /* Gouttes de même taille réelle sur le téléphone et sur l'ordinateur */
    uniforms.uGrain.value = narrowQuery.matches ? 11 : 15;
  }

  const pointer = { x: 0, y: 0, target: 0, light: 0, aimX: 0, aimY: 0, leanX: 0, leanY: 0 };
  function handlePointerMove(event: PointerEvent) {
    if (event.pointerType !== "mouse") return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.target = 1;
    pointer.aimX = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.aimY = (event.clientY / window.innerHeight) * 2 - 1;
  }
  function handlePointerLeave() {
    pointer.target = 0;
    pointer.aimX = 0;
    pointer.aimY = 0;
  }
  window.addEventListener("pointermove", handlePointerMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", handlePointerLeave);

  let elapsed = 20;
  /* Part des effets vivants. À 0, la scène est identique à l'image : c'est
     ainsi que le canvas arrive et repart sans que l'échange se voie. */
  let presence = 0;
  let lastApproach = 0;
  let retreatedAt = -1;

  function settlePresence() {
    if (voyage.approach < lastApproach) retreatedAt = elapsed;
    lastApproach = voyage.approach;
    const target = elapsed - retreatedAt < 0.25 ? voyage.approach : 1;
    presence += (target - presence) * (target < presence ? 0.3 : 0.05);
  }
  const rects = uniforms.uRects.value as number[];

  const tenant: Tenant = {
    name: "voyage",
    slot: parts.slot,
    maxDensity: () => (narrowQuery.matches ? MAX_DENSITY.narrow : MAX_DENSITY.wide),
    wantsCanvas() {
      if (!voyage.isCovering) presence = 0;
      return voyage.isCovering;
    },
    attach,
    render(deltaMs) {
      elapsed += Math.min(deltaMs, 50) / 1000;
      pointer.leanX += (pointer.aimX - pointer.leanX) * 0.05;
      pointer.leanY += (pointer.aimY - pointer.leanY) * 0.05;
      pointer.light += (pointer.target - pointer.light) * 0.08;

      parts.readRects().forEach((rect, index) => {
        rects.splice(index * 4, 4, rect.x, rect.y, rect.width, rect.height);
      });
      uniforms.uTime.value = elapsed;
      settlePresence();
      uniforms.uPresence.value = presence;
      uniforms.uStep.value = voyage.step;
      uniforms.uLean.value = [pointer.leanX, pointer.leanY];
      uniforms.uPointer.value = [pointer.x, pointer.y, pointer.light];
      uniforms.uLod.value = Math.max(0, Math.log2(plates[0].naturalWidth / (rects[2] * renderer.dpr)));
      renderer.render({ scene: glass });
    },
    onFailure: parts.onFailure,
  };
  /* Au-dessus du hero : quand le trajet remplit l'écran, il recouvre le hero */
  const leaveRig = rig.add(tenant, 1);
  const layout = new ResizeObserver(() => rig.refit(tenant));
  layout.observe(parts.slot);

  return {
    destroy() {
      leaveRig();
      layout.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      document.documentElement.removeEventListener("pointerleave", handlePointerLeave);
    },
  };
}
