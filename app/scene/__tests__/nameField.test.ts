import { describe, expect, it } from "vitest";
import { distanceToEdge } from "../nameField";

/** Carré plein de côté `side`, centré dans une grille plus large de 2 de chaque côté. */
function square(side: number) {
  const size = side + 4;
  const coverage = new Float32Array(size * size);
  for (let y = 2; y < side + 2; y++) for (let x = 2; x < side + 2; x++) coverage[y * size + x] = 1;
  return { coverage, size };
}

describe("distanceToEdge", () => {
  it("vaut 0 hors de la lettre et croît d'un pixel par pixel vers le centre", () => {
    const { coverage, size } = square(9);
    const field = distanceToEdge(coverage, size, size);
    const middleRow = Array.from(field.slice(6 * size, 7 * size));
    expect(middleRow).toEqual([0, 0, 1, 2, 3, 4, 5, 4, 3, 2, 1, 0, 0]);
  });

  it("mesure en diagonale, pas en escalier", () => {
    const { coverage, size } = square(9);
    /* Un trou au centre : le point voisin en diagonale est à racine de 2 */
    coverage[6 * size + 6] = 0;
    const field = distanceToEdge(coverage, size, size);
    expect(field[5 * size + 5]).toBeCloseTo(Math.SQRT2, 5);
  });

  it("reste fini sur une ligne entièrement vide", () => {
    const field = distanceToEdge(new Float32Array(12), 4, 3);
    expect(Array.from(field).every((value) => value === 0)).toBe(true);
  });
});
