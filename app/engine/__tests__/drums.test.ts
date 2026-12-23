import { describe, expect, it } from "vitest";
import { createDrums, FIRST_PATTERN, nextHit, STEP_COUNT, STEP_LENGTH, type Hit } from "../drums";

/** Un AudioContext qui compte seulement les sources lancées. */
function createSilentContext() {
  const started: string[] = [];
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = (extra: object) => {
    const self = { connect: (target: unknown) => target, ...extra };
    return self;
  };
  const context = {
    sampleRate: 100,
    destination: {},
    createBuffer: (_: number, length: number) => ({ getChannelData: () => new Float32Array(length) }),
    createGain: () => node({ gain: param() }),
    createBiquadFilter: () => node({ frequency: param() }),
    createBufferSource: () => node({ start: () => started.push("bruit"), stop() {} }),
    createOscillator: () => node({ frequency: param(), start: () => started.push("ton"), stop() {} }),
  };
  return { context: context as unknown as AudioContext, started };
}

const playOnce = (hit: Hit, step: number) => {
  const { context, started } = createSilentContext();
  createDrums(context).play(hit, step, 0);
  return started;
};

describe("la boucle de seize pas", () => {
  it("part d'un rythme complet et audible", () => {
    expect(FIRST_PATTERN).toHaveLength(STEP_COUNT);
    expect(FIRST_PATTERN).toContain(1);
    expect(FIRST_PATTERN).toContain(2);
    expect(STEP_LENGTH * STEP_COUNT).toBeCloseTo((60 / 88) * 4);
  });

  it("fait tourner chaque case : silence, grosse caisse, claquement", () => {
    expect([0, 1, 2].map((hit) => nextHit(hit as Hit))).toEqual([1, 2, 0]);
  });

  it("joue le bon son, avec une charleston un pas sur deux", () => {
    expect(playOnce(0, 1)).toEqual([]);
    expect(playOnce(0, 2)).toEqual(["bruit"]);
    expect(playOnce(1, 1)).toEqual(["ton"]);
    expect(playOnce(2, 1)).toEqual(["bruit", "ton"]);
  });
});
