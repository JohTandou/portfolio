import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/* Le canvas unique reprend les garanties de l'ancienne pluie par section :
   décoratif, en pause quand rien ne le montre, et tout s'arrête en partant. */

const ticks = new Set<(time: number, deltaMs: number) => void>();
const loseContext = vi.fn();

vi.mock("../../engine/clock", () => ({
  onTick: (callback: (time: number, deltaMs: number) => void) => {
    ticks.add(callback);
    return () => ticks.delete(callback);
  },
}));
vi.mock("ogl", () => ({
  Renderer: class {
    dpr = 1;
    gl = { getExtension: () => ({ loseContext }) };
  },
}));

const tick = (deltaMs = 16) => ticks.forEach((callback) => callback(0, deltaMs));

function createTenant(name: string, isShown: () => boolean) {
  return {
    name,
    slot: document.createElement("div"),
    maxDensity: () => 1,
    wantsCanvas: isShown,
    attach: vi.fn(),
    render: vi.fn(),
    onFailure: vi.fn(),
  };
}

describe("canvas unique", () => {
  beforeEach(() => {
    vi.resetModules();
    ticks.clear();
    loseContext.mockClear();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({} as never);
  });
  afterEach(() => vi.restoreAllMocks());

  it("sans WebGL2, la page garde ses images", async () => {
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
    const { openRig } = await import("../rig");
    expect(openRig()).toBeNull();
  });

  it("va au lieu affiché le plus prioritaire, et reste invisible aux lecteurs d'écran", async () => {
    const { openRig } = await import("../rig");
    const rig = openRig()!;
    expect(openRig()).toBe(rig);
    const hero = createTenant("hero", () => true);
    const trip = createTenant("voyage", () => true);
    rig.add(hero, 0);
    rig.add(trip, 1);
    tick();
    const canvas = trip.slot.querySelector("canvas")!;
    expect(canvas.getAttribute("aria-hidden")).toBe("true");
    expect(canvas.dataset.scene).toBe("voyage");
    expect(hero.slot.querySelector("canvas")).toBeNull();
    expect(trip.render).toHaveBeenCalledTimes(1);
    expect(hero.render).not.toHaveBeenCalled();
  });

  it("ne dessine plus rien quand aucun lieu ne le montre, puis reprend", async () => {
    const { openRig } = await import("../rig");
    let isShown = true;
    const hero = createTenant("hero", () => isShown);
    openRig()!.add(hero, 0);
    tick();
    isShown = false;
    tick();
    tick();
    expect(hero.render).toHaveBeenCalledTimes(1);
    expect(hero.slot.querySelector("canvas")!.dataset.running).toBe("false");
    isShown = true;
    tick();
    expect(hero.render).toHaveBeenCalledTimes(2);
  });

  it("quitte l'horloge et rend le contexte quand le dernier lieu s'en va", async () => {
    const { openRig } = await import("../rig");
    const hero = createTenant("hero", () => true);
    const leave = openRig()!.add(hero, 0);
    tick();
    expect(ticks.size).toBe(1);
    leave();
    expect(ticks.size).toBe(0);
    expect(hero.slot.querySelector("canvas")).toBeNull();
    expect(loseContext).toHaveBeenCalledTimes(1);
  });
});
