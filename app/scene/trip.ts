import { Mesh, Program, Texture, Triangle, type OGLRenderingContext } from "ogl";
import type { TripState } from "../engine/journey";
import { onTick } from "../engine/clock";
import { NARROW, type RideScene } from "../engine/ride";
import { TRIP_VERTEX } from "./chunks";
import { loadPixels, openRig, type Tenant } from "./rig";

/* ============================================================
   La scène d'un trajet, locataire du canvas (voir rig.ts).
   Elle dessine d'abord les images à leur place exacte, puis leur rend
   la vie : l'échange avec les <img> ne se voit pas.
   ============================================================ */

interface TripOptions extends RideScene {
  name: string;
  state: TripState;
  /** Quand deux lieux se touchent, le plus prioritaire reçoit le canvas. */
  priority: number;
  /** Shader de fragments : le dessin des lieux de ce trajet. */
  shader: string;
  /** Uniforms propres à ce trajet, en plus des communs. */
  uniforms: (gl: OGLRenderingContext) => Record<string, { value: unknown }>;
  /** Écrit les uniforms propres à ce trajet, à chaque image. */
  animate: (uniforms: Record<string, { value: unknown }>, seconds: number) => void;
  /** Le canvas vient d'arriver ou de changer de taille. */
  onAttach?: (uniforms: Record<string, { value: unknown }>, gl: OGLRenderingContext) => void;
}

const MAX_DENSITY = { wide: 1.75, narrow: 1.5 };

const nextFrame = () => new Promise<void>((resolve) => {
  const stop = onTick(() => {
    stop();
    resolve();
  });
});

/** Uniforms que tout shader de trajet déclare. */
function tripUniforms(plates: Texture[], masks: Texture[]) {
  return {
    ...Object.fromEntries(plates.map((value, index) => [`tPlate${index}`, { value }])),
    ...Object.fromEntries(masks.map((value, index) => [`tMask${index}`, { value }])),
    /* Tableau simple : OGL ignore les tableaux typés pour les uniforms indexés */
    uRects: { value: new Array<number>(plates.length * 4).fill(1) },
    uResolution: { value: [1, 1] },
    uLean: { value: [0, 0] },
    uPointer: { value: [0, 0, 0] },
    uTime: { value: 0 },
    uPresence: { value: 0 },
    uLod: { value: 0 },
    uGrain: { value: 14 },
  };
}

/** Compile le shader sans bloquer la page. La carte graphique garde le résultat :
 *  quand OGL redemande le même programme, il est déjà prêt. Sans cette avance,
 *  la première compilation fige le défilement jusqu'à 400 ms sur téléphone. */
async function compileAhead(gl: OGLRenderingContext, sources: { vertex: string; fragment: string }) {
  const parallel = gl.getExtension("KHR_parallel_shader_compile") as { COMPLETION_STATUS_KHR: number } | null;
  if (!parallel) return;
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, sources.vertex], [gl.FRAGMENT_SHADER, sources.fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  while (!gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) await nextFrame();
  return () => gl.deleteProgram(program);
}

export async function createTripScene(options: TripOptions): Promise<{ destroy: () => void } | null> {
  const { slot, state } = options;
  /* Les lieux suivants attendent hors champ : laissées en chargement différé,
     leurs images n'arriveraient jamais et la scène non plus */
  options.images.forEach((image) => { image.loading = "eager"; });
  const [plates, masks] = await Promise.all([
    Promise.all(options.images.map((image) => image.decode().then(() => loadPixels(image.currentSrc || image.src)))),
    Promise.all(options.maskSrcs.map(loadPixels)),
  ]);
  const rig = openRig();
  if (!rig) return null;
  const { renderer, gl } = rig;

  const source = { vertex: TRIP_VERTEX, fragment: options.shader };
  const releaseAdvance = await compileAhead(gl, source);

  /* OGL les accepte, ses types ne les connaissent pas encore */
  const pixels = (image: ImageBitmap | HTMLImageElement) => image as HTMLImageElement;
  const plateWidth = plates[0].width;
  const plateTextures = plates.map((image) => new Texture(gl, {
    image: pixels(image), flipY: false, minFilter: gl.LINEAR_MIPMAP_LINEAR, generateMipmaps: true,
  }));
  const maskTextures = masks.map((image) => new Texture(gl, {
    /* Niveaux réduits : la mise au point lit les contours adoucis */
    image: pixels(image), flipY: false, minFilter: gl.LINEAR_MIPMAP_LINEAR, generateMipmaps: true,
  }));
  /* Une image envoyée au processeur graphique par affichage : toutes ensemble,
     elles figeraient le défilement une demi-seconde sur un téléphone */
  for (const texture of [...plateTextures, ...maskTextures]) {
    await nextFrame();
    texture.update();
  }
  /* La carte graphique a sa copie : on rend la mémoire, précieuse sur téléphone */
  [...plates, ...masks].forEach((image) => { if (image instanceof ImageBitmap) image.close(); });
  await nextFrame();
  const uniforms: Record<string, { value: unknown }> = { ...tripUniforms(plateTextures, maskTextures), ...options.uniforms(gl) };
  const program = new Program(gl, { ...source, depthTest: false, depthWrite: false, uniforms });
  releaseAdvance?.();
  const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });
  mesh.frustumCulled = false;
  const narrowQuery = window.matchMedia(NARROW);

  function attach() {
    const width = slot.offsetWidth;
    const height = slot.offsetHeight;
    renderer.setSize(width, height);
    uniforms.uResolution.value = [width, height];
    /* Gouttes de même taille réelle sur le téléphone et sur l'ordinateur */
    uniforms.uGrain.value = narrowQuery.matches ? 11 : 15;
    options.onAttach?.(uniforms, gl);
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
    if (state.approach < lastApproach) retreatedAt = elapsed;
    lastApproach = state.approach;
    const target = elapsed - retreatedAt < 0.25 ? state.approach : 1;
    presence += (target - presence) * (target < presence ? 0.3 : 0.05);
  }
  const rects = uniforms.uRects.value as number[];

  const tenant: Tenant = {
    name: options.name,
    slot,
    maxDensity: () => (narrowQuery.matches ? MAX_DENSITY.narrow : MAX_DENSITY.wide),
    wantsCanvas() {
      if (!state.isCovering) presence = 0;
      return state.isCovering;
    },
    attach,
    render(deltaMs) {
      const seconds = Math.min(deltaMs, 50) / 1000;
      elapsed += seconds;
      pointer.leanX += (pointer.aimX - pointer.leanX) * 0.05;
      pointer.leanY += (pointer.aimY - pointer.leanY) * 0.05;
      pointer.light += (pointer.target - pointer.light) * 0.08;

      options.readRects().forEach((rect, index) => {
        rects.splice(index * 4, 4, rect.x, rect.y, rect.width, rect.height);
      });
      settlePresence();
      uniforms.uTime.value = elapsed;
      uniforms.uPresence.value = presence;
      uniforms.uLean.value = [pointer.leanX, pointer.leanY];
      uniforms.uPointer.value = [pointer.x, pointer.y, pointer.light];
      uniforms.uLod.value = Math.max(0, Math.log2(plateWidth / (rects[2] * renderer.dpr)));
      options.animate(uniforms, seconds);
      renderer.render({ scene: mesh });
    },
    onFailure: options.onFailure,
  };
  const leaveRig = rig.add(tenant, options.priority);
  const layout = new ResizeObserver(() => rig.refit(tenant));
  layout.observe(slot);

  return {
    destroy() {
      leaveRig();
      layout.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      document.documentElement.removeEventListener("pointerleave", handlePointerLeave);
    },
  };
}
