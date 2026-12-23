import { describe, expect, it } from "vitest";
import { coverRect } from "../obstacles";

describe("coverRect — même cadrage que object-fit: cover", () => {
  it("remplit la largeur d'un écran large et rogne en hauteur", () => {
    const rect = coverRect({ x: 0, y: 0, width: 2560, height: 1080 }, 1600, 900, 0.14, 0);
    expect(rect).toEqual({ x: 0, y: 0, width: 2560, height: 1440 });
  });

  it("remplit la hauteur d'un écran étroit et respecte la position horizontale", () => {
    const rect = coverRect({ x: 0, y: 0, width: 390, height: 450 }, 1600, 900, 0.17, 0);
    expect(rect.width).toBe(800);
    expect(rect.x).toBeCloseTo((390 - 800) * 0.17);
  });
});
