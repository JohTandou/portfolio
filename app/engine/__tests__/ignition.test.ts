import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { tick } = vi.hoisted(() => ({ tick: { run: (_time: number, _delta: number) => {} } }));
vi.mock("../clock", () => ({
  onTick: (callback: typeof tick.run) => {
    tick.run = callback;
    return () => { tick.run = () => {}; };
  },
}));

/* Node 26 masque le localStorage de jsdom */
const stored = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (key: string) => stored.get(key) ?? null,
  setItem: (key: string, value: string) => stored.set(key, value),
});

import { ignite, VISITED_KEY } from "../ignition";
import { journey } from "../journey";

/** Fait avancer l'horloge simulée, par images de 16 ms. */
async function advance(seconds: number) {
  await Promise.resolve();
  for (let elapsed = 0; elapsed < seconds; elapsed += 0.016) tick.run(0, 16);
}

const options = () => ({ onTextCue: vi.fn(), onProgress: vi.fn(), onDone: vi.fn() });
const never = () => new Promise<void>(() => {});

describe("allumage", () => {
  beforeEach(() => {
    stored.clear();
    journey.exposure = 1;
  });
  let stop: () => void = () => {};
  afterEach(() => stop());

  it("éclaire la ville, fait tomber le texte une fois, puis mémorise la visite", async () => {
    const events = options();
    stop = ignite({ tasks: [Promise.resolve()], ...events });
    expect(journey.exposure).toBe(0);
    await advance(2.2);
    expect(journey.exposure).toBe(1);
    expect(events.onTextCue).toHaveBeenCalledTimes(1);
    expect(events.onDone).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(VISITED_KEY)).toBe("true");
  });

  it("ne dépasse pas son plafond, même si le chargement ne finit jamais", async () => {
    const events = options();
    stop = ignite({ tasks: [never()], ...events });
    await advance(1.5);
    expect(events.onDone).not.toHaveBeenCalled();
    /* 1,5 s + 1,1 s : le plafond de 2,6 s */
    await advance(1.12);
    expect(events.onDone).toHaveBeenCalledTimes(1);
  });

  it("se passe d'une touche, d'un clic ou d'un défilement", async () => {
    const events = options();
    stop = ignite({ tasks: [never()], ...events });
    window.dispatchEvent(new Event("wheel"));
    await advance(0.4);
    expect(events.onDone).toHaveBeenCalledTimes(1);
  });
});
