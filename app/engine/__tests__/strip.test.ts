import { describe, expect, it } from "vitest";
import { layoutStrip, pauseAt, placeFrom, PLATE_ASPECT, stepFrom, type StripView } from "../strip";

const view: StripView = {
  width: 1440, height: 900, focus: [0.35, 0.4, 0.6], place: 0, depth: 0, isNarrow: false,
};

describe("la bande des lieux", () => {
  it("cadre chaque lieu comme object-fit: cover", () => {
    [0, 1, 2].forEach((place) => {
      const rect = layoutStrip({ ...view, place })[place];
      expect(rect.width).toBeCloseTo(900 * PLATE_ASPECT);
      expect(rect.x).toBeCloseTo((1440 - rect.width) * view.focus[place]);
      expect(rect.x).toBeLessThanOrEqual(0);
      expect(rect.x + rect.width).toBeGreaterThanOrEqual(1440);
    });
  });

  it("ne laisse aucun trou entre deux lieux, même pendant l'avancée", () => {
    for (const place of [0, 0.5, 1, 1.4, 2]) {
      const [a, b, c] = layoutStrip({ ...view, place, depth: 0.8 });
      expect(a.x + a.width).toBeCloseTo(b.x);
      expect(c.x).toBeLessThanOrEqual(b.x + b.width + 0.001);
    }
  });

  it("garde l'atelier hors champ tant qu'on est dans le couloir", () => {
    for (const [width, height] of [[1440, 900], [2560, 1080], [1024, 768], [3440, 1440]]) {
      for (const depth of [0, 0.25, 0.5, 0.75, 1]) {
        const workshop = layoutStrip({ ...view, width, height, place: 1, depth })[2];
        expect(workshop.x).toBeGreaterThanOrEqual(width - 0.001);
      }
    }
  });

  it("ne déplace pas l'arête du mur quand la caméra avance", () => {
    const edge = (depth: number) => {
      const rect = layoutStrip({ ...view, place: 1, depth })[1];
      return rect.x + 0.56 * rect.width;
    };
    expect(edge(1)).toBeCloseTo(edge(0));
  });

  it("ne découvre jamais le bord gauche ni le bas du couloir", () => {
    const rect = layoutStrip({ ...view, place: 1, depth: 1 })[1];
    expect(rect.x).toBeLessThanOrEqual(0);
    expect(rect.y).toBeLessThanOrEqual(0);
    expect(rect.y + rect.height).toBeGreaterThanOrEqual(900);
  });
});

describe("la bande sans couloir, avec recouvrements", () => {
  const ride: StripView = { ...view, corridor: -1, overlaps: [0, 0.22, 0] };

  it("fait recouvrir l'image précédente de la part demandée", () => {
    const [a, b, c] = layoutStrip({ ...ride, place: 0.5 });
    expect(b.x).toBeCloseTo(a.x + a.width * 0.78);
    expect(c.x).toBeCloseTo(b.x + b.width);
  });

  it("garde le cadrage de chaque lieu une fois arrivé", () => {
    [0, 1, 2].forEach((place) => {
      const rect = layoutStrip({ ...ride, place })[place];
      expect(rect.x).toBeCloseTo((1440 - rect.width) * view.focus[place]);
    });
  });

  it("n'agrandit aucun lieu", () => {
    const widths = layoutStrip({ ...ride, depth: 1 }).map(({ width }) => width);
    expect(new Set(widths).size).toBe(1);
  });
});

describe("la lecture du défilement", () => {
  it("passe d'un lieu au suivant quand sa section traverse l'écran", () => {
    expect(placeFrom([900, 5000], 900)).toBe(0);
    expect(placeFrom([100, 5000], 900)).toBe(1);
    expect(placeFrom([-4000, 100], 900)).toBe(2);
    const halfway = placeFrom([500, 5000], 900);
    expect(halfway).toBeGreaterThan(0);
    expect(halfway).toBeLessThan(1);
  });

  it("marque un arrêt devant chaque mission, sans jamais reculer", () => {
    expect(pauseAt(2.15)).toBe(2);
    expect(pauseAt(1.85)).toBe(2);
    expect(pauseAt(1.5)).toBeCloseTo(1.5);
    let previous = -1;
    for (let step = -1; step <= 4; step += 0.05) {
      expect(pauseAt(step)).toBeGreaterThanOrEqual(previous);
      previous = pauseAt(step);
    }
  });

  it("suit la mission lue, avant, entre et après", () => {
    const centers = [1000, 2000, 3000];
    expect(stepFrom(centers, -500)).toBe(-1);
    expect(stepFrom(centers, 1000)).toBe(0);
    expect(stepFrom(centers, 1500)).toBe(0.5);
    expect(stepFrom(centers, 9000)).toBe(2);
    expect(stepFrom([], 100)).toBe(-1);
  });
});
