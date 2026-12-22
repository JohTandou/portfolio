import { Renderer, Texture } from "ogl";
import { onTick } from "../engine/clock";
import { journey, PAN_SPEED } from "../engine/journey";
import { buildImpactMap, coverRect, type CoverRect } from "./obstacles";
import { createName } from "./name";
import { buildNameField } from "./nameField";
import { createPace } from "./pace";
import { createPlate } from "./plates";
import { createRain } from "./rain";

/* ============================================================
   La scène : un seul canvas WebGL2 pour tout le site.
   Il se loge dans l'emplacement du lieu affiché, sous le texte, et
   défile donc nativement avec lui : aucun décalage au doigt.
   Chargée en différé. Sans WebGL2, l'image d'origine reste affichée.
   ============================================================ */

export interface StageParts {
  slot: HTMLElement;
  image: HTMLImageElement;
  name: HTMLElement;
  reliefSrc: string;
  figureSrc: string;
  /** Appelée si le contexte graphique est perdu ou trop lent. */
  onFailure: () => void;
}

export interface Stage {
  destroy: () => void;
}

const NARROW = "(max-width: 899px), (max-aspect-ratio: 1/1)";

/** Téléphone couché : mêmes moyens qu'un téléphone, composition d'un ordinateur. */
const LYING = "(max-height: 480px) and (min-aspect-ratio: 1/1)";

const DROPS = {
  wide: { calm: 7000, full: 120000 },
  narrow: { calm: 2600, full: 30000 },
};
const MAX_DENSITY = { wide: 2, narrow: 1.5 };

const POINTER_RADIUS = 92;

function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  return image.decode().then(() => image);
}

export async function createStage(parts: StageParts): Promise<Stage | null> {
  const { slot, name, image } = parts;
  const [plateImage, reliefImage, figureImage] = await Promise.all([
    /* Même adresse que l'image affichée : elle sort du cache */
    image.decode().then(() => loadImage(image.currentSrc || image.src)),
    loadImage(parts.reliefSrc),
    loadImage(parts.figureSrc),
    document.fonts.ready,
  ]);

  const canvas = document.createElement("canvas");
  if (!canvas.getContext("webgl2", { alpha: false, depth: false, antialias: false })) return null;

  const renderer = new Renderer({
    canvas, alpha: false, depth: false, antialias: false, autoClear: false,
    powerPreference: "high-performance",
  });
  const { gl } = renderer;
  canvas.className = "stage";
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.scene = "hero";
  slot.append(canvas);

  const plateTexture = new Texture(gl, {
    /* Les niveaux réduits donnent au shader la lueur moyenne autour d'un point */
    image: plateImage, flipY: false, minFilter: gl.LINEAR_MIPMAP_LINEAR, generateMipmaps: true,
  });
  const reliefTexture = new Texture(gl, {
    image: reliefImage, flipY: false, minFilter: gl.LINEAR, generateMipmaps: false,
  });
  const impactTexture = new Texture(gl, {
    image: new Float32Array([1, 1, 1, 1]), width: 1, height: 1,
    type: gl.FLOAT, format: gl.RGBA, internalFormat: (gl as WebGL2RenderingContext).RGBA32F,
    minFilter: gl.NEAREST, magFilter: gl.NEAREST, generateMipmaps: false, flipY: false,
  });

  const plate = createPlate(gl, plateTexture, reliefTexture);
  const rain = createRain(gl, impactTexture, plateTexture);
  const nameTexture = new Texture(gl, {
    image: new Float32Array(4), width: 1, height: 1,
    /* Demi-précision : assez fine pour les pentes, et filtrable partout */
    type: gl.FLOAT, format: gl.RGBA, internalFormat: (gl as WebGL2RenderingContext).RGBA16F,
    minFilter: gl.LINEAR, magFilter: gl.LINEAR, generateMipmaps: false, flipY: false,
  });
  const letters = createName(gl, nameTexture, plateTexture);

  const narrowQuery = window.matchMedia(NARROW);
  let width = 1;
  let height = 1;
  let plateRect: CoverRect = { x: 0, y: 0, width: 1, height: 1 };
  let budget = 1;
  let densityCap = Infinity;

  /* ── Mesures : refaites seulement quand la mise en page change ── */
  function measure() {
    const origin = slot.getBoundingClientRect();
    const box = image.getBoundingClientRect();
    if (!origin.width || !origin.height) return;
    const isNarrow = narrowQuery.matches;
    const [positionX, positionY] = getComputedStyle(image)
      .objectPosition.split(" ")
      .map((value) => parseFloat(value) / 100);

    width = origin.width;
    height = origin.height;
    plateRect = coverRect(
      { x: box.left - origin.left, y: box.top - origin.top, width: box.width, height: box.height },
      image.naturalWidth, image.naturalHeight, positionX, positionY,
    );

    const cap = Math.min(densityCap, isNarrow ? MAX_DENSITY.narrow : MAX_DENSITY.wide);
    renderer.dpr = Math.min(window.devicePixelRatio || 1, cap);
    renderer.setSize(width, height);

    /* Le nom est mesuré à sa place d'origine, même en plein travelling */
    const previous = name.style.transform;
    name.style.transform = "none";
    const map = buildImpactMap(origin, name, figureImage, plateRect);
    const field = buildNameField(origin, name, renderer.dpr);
    name.style.transform = previous;
    if (field) {
      nameTexture.image = field.data;
      nameTexture.width = field.columns;
      nameTexture.height = field.rows;
      nameTexture.needsUpdate = true;
      letters.program.uniforms.uBox.value = field.box;
      letters.program.uniforms.uTexel.value = [1 / field.columns, 1 / field.rows];
      letters.program.uniforms.uFontSize.value = field.fontSize;
      rain.program.uniforms.uEaves.value = field.eaves;
    }
    letters.program.uniforms.uResolution.value = [width, height];
    impactTexture.image = map.data;
    impactTexture.width = map.columns;
    impactTexture.height = 1;
    impactTexture.needsUpdate = true;

    plate.program.uniforms.uResolution.value = [width, height];
    plate.program.uniforms.uPlate.value = [plateRect.x, plateRect.y, plateRect.width, plateRect.height];
    plate.program.uniforms.uIsNarrow.value = isNarrow && !window.matchMedia(LYING).matches ? 1 : 0;
    rain.program.uniforms.uPlate.value = plate.program.uniforms.uPlate.value;
    rain.program.uniforms.uResolution.value = [width, height];
    rain.program.uniforms.uGround.value = isNarrow ? [0.62, 1.1] : [0.66, 1.12];
  }

  /* ── Regard et abri du curseur ── */
  const pointer = { x: 0, y: 0, radius: 0, targetRadius: 0, leanX: 0, leanY: 0, aimX: 0, aimY: 0 };
  function handlePointerMove(event: PointerEvent) {
    const origin = slot.getBoundingClientRect();
    pointer.x = event.clientX - origin.left;
    pointer.y = event.clientY - origin.top;
    pointer.targetRadius = pointer.y >= 0 && pointer.y <= height ? POINTER_RADIUS : 0;
    if (event.pointerType === "mouse") {
      pointer.aimX = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.aimY = (event.clientY / window.innerHeight) * 2 - 1;
    }
  }
  function handlePointerEnd(event: PointerEvent) {
    if (event.pointerType !== "mouse") pointer.targetRadius = 0;
  }
  function handlePointerLeave() {
    pointer.targetRadius = 0;
    pointer.aimX = 0;
    pointer.aimY = 0;
  }
  window.addEventListener("pointermove", handlePointerMove, { passive: true });
  window.addEventListener("pointerup", handlePointerEnd, { passive: true });
  window.addEventListener("pointercancel", handlePointerEnd, { passive: true });
  document.documentElement.addEventListener("pointerleave", handlePointerLeave);

  /* ── Rendu ── */
  let isOnScreen = true;
  let elapsed = 40;
  /* La pluie a sa propre horloge : on peut la retenir sans figer la ville */
  let rainTime = 40;
  let frameAverage = 16;
  let warmup = 0;
  let pace: ReturnType<typeof createPace> | null = null;

  function dropCount() {
    const { calm, full } = narrowQuery.matches ? DROPS.narrow : DROPS.wide;
    /* Progression géométrique : on perçoit des rapports, pas des écarts */
    const wanted = calm * Math.pow(full / calm, journey.charge) * journey.rain;
    return Math.round(Math.min(wanted, full * budget));
  }

  function adaptTo(deltaMs: number) {
    /* Les premières images paient la compilation des shaders */
    if (warmup < 20) {
      warmup += 1;
      return;
    }
    frameAverage += (Math.min(deltaMs, 400) - frameAverage) * 0.08;
    pace ??= createPace(renderer.dpr);
    const verdict = pace(deltaMs);
    if (!verdict) return;
    if (verdict === "hopeless") {
      parts.onFailure();
      return;
    }
    budget = verdict.budget;
    if (verdict.density !== renderer.dpr) {
      densityCap = verdict.density;
      measure();
    }
  }

  function render(_time: number, deltaMs: number) {
    if (!isOnScreen) return;
    adaptTo(deltaMs);
    elapsed += Math.min(deltaMs, 50) / 1000;

    const { pan, charge, exposure, flash, hold, surge } = journey;
    /* Retenue, elle glisse encore d'un souffle : l'arrêt total semblerait une panne */
    rainTime += (Math.min(deltaMs, 50) / 1000) * (Math.pow(1 - hold, 2) * (1 + surge) + hold * 0.006);
    /* Sans souris, la caméra tourne seule autour des gouttes */
    if (narrowQuery.matches) {
      pointer.aimX = Math.sin(elapsed * 0.55) * hold;
      pointer.aimY = Math.cos(elapsed * 0.4) * 0.5 * hold;
    }

    pointer.leanX += (pointer.aimX - pointer.leanX) * 0.05;
    pointer.leanY += (pointer.aimY - pointer.leanY) * 0.05;
    pointer.radius += (pointer.targetRadius - pointer.radius) * 0.18;

    const scenery = plate.program.uniforms;
    scenery.uTime.value = elapsed;
    scenery.uPan.value = pan * PAN_SPEED.city * plateRect.width;
    scenery.uLean.value = [pointer.leanX, pointer.leanY];
    scenery.uExposure.value = exposure;
    scenery.uCharge.value = charge;
    scenery.uRain.value = journey.rain;
    scenery.uFlash.value = flash;
    scenery.uHold.value = hold;

    const drops = dropCount();
    const weather = rain.program.uniforms;
    weather.uTime.value = rainTime;
    weather.uHold.value = hold;
    weather.uLean.value = scenery.uLean.value;
    weather.uPan.value = scenery.uPan.value;
    weather.uFlash.value = flash;
    weather.uShift.value = [-pan * PAN_SPEED.name * width, -pan * PAN_SPEED.city * plateRect.width];
    weather.uPointer.value = [pointer.x, pointer.y, pointer.radius < 1 ? 0 : pointer.radius];
    weather.uCharge.value = charge;
    weather.uExposure.value = exposure;
    rain.setCount(drops);

    const metal = letters.program.uniforms;
    metal.uTime.value = elapsed;
    metal.uShift.value = weather.uShift.value[0];
    metal.uExposure.value = exposure;
    metal.uRain.value = journey.rain;
    metal.uCharge.value = charge;
    metal.uFlash.value = flash;
    metal.uLight.value = [pointer.x, pointer.y, pointer.radius / POINTER_RADIUS];
    metal.uLean.value = scenery.uLean.value;

    renderer.render({ scene: plate });
    if (drops > 0) renderer.render({ scene: rain.mesh });
    renderer.render({ scene: letters.mesh });

    journey.measured.drops = drops;
    journey.measured.fps = Math.round(1000 / Math.max(frameAverage, 1));
  }

  measure();
  const removeTick = onTick(render);

  const visibility = new IntersectionObserver(([entry]) => {
    isOnScreen = entry.isIntersecting;
    canvas.dataset.running = String(isOnScreen);
  });
  visibility.observe(slot);
  const layout = new ResizeObserver(measure);
  layout.observe(slot);
  layout.observe(name);

  function handleContextLost(event: Event) {
    event.preventDefault();
    parts.onFailure();
  }
  canvas.addEventListener("webglcontextlost", handleContextLost);

  return {
    destroy() {
      removeTick();
      visibility.disconnect();
      layout.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerEnd);
      window.removeEventListener("pointercancel", handlePointerEnd);
      document.documentElement.removeEventListener("pointerleave", handlePointerLeave);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.remove();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      journey.measured.drops = 0;
      journey.measured.fps = 0;
    },
  };
}
