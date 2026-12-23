import { Renderer } from "ogl";
import { onTick } from "../engine/clock";
import { createPace } from "./pace";

/* ============================================================
   Un seul canvas WebGL2 pour tout le site, prêté aux lieux.
   Chaque lieu est un locataire : il reçoit le canvas dans son propre
   emplacement quand il occupe l'écran, et le rend en partant. Le canvas
   défile donc nativement avec le lieu, sans décalage au doigt.
   ============================================================ */

type Gl = Renderer["gl"];

export interface Tenant {
  name: string;
  slot: HTMLElement;
  /** Densité de pixels maximale dans cette mise en page. */
  maxDensity: () => number;
  wantsCanvas: () => boolean;
  /** Le canvas vient d'arriver ou de changer de densité. */
  attach: () => void;
  render: (deltaMs: number, budget: number, frameMs: number) => void;
  /** Contexte perdu ou machine trop lente : l'image de secours reprend. */
  onFailure: () => void;
}

export interface Rig {
  renderer: Renderer;
  gl: Gl;
  /** Le premier locataire ajouté avec la plus haute priorité passe devant. */
  add: (tenant: Tenant, priority: number) => () => void;
  /** Redemande une mise en place au locataire en cours. */
  refit: (tenant: Tenant) => void;
}

/** Les premières images paient la compilation des shaders. */
const WARMUP_FRAMES = 20;

let current: Rig | null = null;

function createRig(): Rig | null {
  const canvas = document.createElement("canvas");
  if (!canvas.getContext("webgl2", { alpha: false, depth: false, antialias: false })) return null;

  const renderer = new Renderer({
    canvas, alpha: false, depth: false, antialias: false, autoClear: false,
    powerPreference: "high-performance",
  });
  const { gl } = renderer;
  canvas.className = "stage";
  canvas.setAttribute("aria-hidden", "true");

  const tenants: { tenant: Tenant; priority: number }[] = [];
  let host: Tenant | null = null;
  let pace: ReturnType<typeof createPace> | null = null;
  let warmup = 0;
  let budget = 1;
  let densityCap = Infinity;
  let frameAverage = 16;

  function fit() {
    if (!host) return;
    renderer.dpr = Math.min(window.devicePixelRatio || 1, host.maxDensity(), densityCap);
    host.attach();
  }

  function lendTo(tenant: Tenant | null) {
    host = tenant;
    canvas.dataset.running = String(Boolean(tenant));
    if (!tenant) return;
    canvas.dataset.scene = tenant.name;
    if (canvas.parentElement !== tenant.slot) tenant.slot.append(canvas);
    /* Chaque lieu a son coût : on repart de la pleine qualité */
    pace = null;
    warmup = 0;
    budget = 1;
    densityCap = Infinity;
    fit();
  }

  function adaptTo(tenant: Tenant, deltaMs: number) {
    if (warmup < WARMUP_FRAMES) {
      warmup += 1;
      return;
    }
    frameAverage += (Math.min(deltaMs, 400) - frameAverage) * 0.08;
    pace ??= createPace(renderer.dpr);
    const verdict = pace(deltaMs);
    if (!verdict) return;
    if (verdict === "hopeless") {
      tenant.onFailure();
      return;
    }
    budget = verdict.budget;
    if (verdict.density !== renderer.dpr) {
      densityCap = verdict.density;
      fit();
    }
  }

  const removeTick = onTick((_time, deltaMs) => {
    const wanted = tenants.find(({ tenant }) => tenant.wantsCanvas())?.tenant ?? null;
    if (wanted !== host) lendTo(wanted);
    if (!host) return;
    adaptTo(host, deltaMs);
    host?.render(deltaMs, budget, frameAverage);
  });

  function handleContextLost(event: Event) {
    event.preventDefault();
    [...tenants].forEach(({ tenant }) => tenant.onFailure());
  }
  canvas.addEventListener("webglcontextlost", handleContextLost);

  return {
    renderer,
    gl,
    refit(tenant) {
      if (tenant === host) fit();
    },
    add(tenant, priority) {
      const entry = { tenant, priority };
      tenants.push(entry);
      tenants.sort((a, b) => b.priority - a.priority);
      return () => {
        const index = tenants.indexOf(entry);
        if (index < 0) return;
        tenants.splice(index, 1);
        if (host === tenant) {
          host = null;
          canvas.remove();
        }
        if (tenants.length) return;
        removeTick();
        canvas.removeEventListener("webglcontextlost", handleContextLost);
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        current = null;
      };
    },
  };
}

/** Le canvas du site, créé à la première demande. null sans WebGL2. */
export function openRig(): Rig | null {
  current ??= createRig();
  return current;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  return image.decode().then(() => image);
}

/** Une image prête pour la carte graphique. Décodée hors du fil principal :
 *  une <img> serait décodée une seconde fois au moment de l'envoi. */
export async function loadPixels(src: string): Promise<ImageBitmap | HTMLImageElement> {
  const image = await loadImage(src);
  /* Safari ancien refuse les options : l'image elle-même convient toujours */
  return createImageBitmap(image, { premultiplyAlpha: "none" }).catch(() => image);
}
