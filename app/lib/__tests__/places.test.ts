import { describe, expect, it } from "vitest";
import { PLACES } from "../places";

describe("lieux du trajet", () => {
  it("compte dix lieux et dix images distinctes", () => {
    expect(PLACES).toHaveLength(10);
    expect(new Set(PLACES.map(({ image }) => image)).size).toBe(10);
  });

  it("fait alterner le côté du mur, condition du raccord entre deux images", () => {
    PLACES.slice(1).forEach((place, index) => expect(place.wall).not.toBe(PLACES[index].wall));
  });
});
