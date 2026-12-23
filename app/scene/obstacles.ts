/* ============================================================
   Carte des impacts : à quelle hauteur chaque goutte est-elle arrêtée ?
   Pour chaque colonne de départ, on suit le rayon incliné de la pluie
   jusqu'au premier pixel d'une lettre ou de la silhouette.
   Le shader n'a plus qu'une lecture de texture à faire par goutte.
   ============================================================ */

/** Dérive horizontale de la pluie, en pixels par pixel de chute. */
export const RAIN_SLOPE = 0.055;
/** La pluie part un peu au-delà du bord droit, puisqu'elle dérive à gauche. */
export const RAIN_SPAN = 1.08;
/** Valeur « rien n'arrête cette goutte ». */
const NO_HIT = 1;

export interface CoverRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Rectangle réellement occupé par une image en object-fit: cover. */
export function coverRect(
  box: CoverRect,
  naturalWidth: number,
  naturalHeight: number,
  positionX: number,
  positionY: number,
): CoverRect {
  const scale = Math.max(box.width / naturalWidth, box.height / naturalHeight);
  const width = naturalWidth * scale;
  const height = naturalHeight * scale;
  return {
    x: box.x + (box.width - width) * positionX,
    y: box.y + (box.height - height) * positionY,
    width,
    height,
  };
}

interface TextLine {
  left: number;
  right: number;
  baseline: number;
}

/** Dessine le texte à l'identique, lettre par lettre, et rend ses lignes.
 *  Lettre par lettre car canvas.letterSpacing manque à certains navigateurs. */
export function drawText(
  context: CanvasRenderingContext2D,
  element: HTMLElement,
  origin: DOMRect,
): TextLine[] {
  const style = getComputedStyle(element);
  context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  context.textBaseline = "alphabetic";
  context.fillStyle = "#fff";
  const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } =
    context.measureText("H");

  const lines = new Map<number, TextLine>();
  const range = document.createRange();
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    for (let index = 0; index < node.data.length; index++) {
      if (!node.data[index].trim()) continue;
      range.setStart(node, index);
      range.setEnd(node, index + 1);
      const rect = range.getBoundingClientRect();
      const left = rect.left - origin.left;
      const baseline =
        rect.top - origin.top + (rect.height - ascent - descent) / 2 + ascent;
      context.fillText(node.data[index], left, baseline);

      const key = Math.round(baseline);
      const line = lines.get(key) ?? { left, right: left, baseline };
      line.left = Math.min(line.left, left);
      line.right = Math.max(line.right, left + rect.width);
      lines.set(key, line);
    }
  }
  return [...lines.values()];
}

/** Hauteur du premier obstacle sur chaque rayon, normalisée par la hauteur. */
function traceRays(
  alpha: Uint8ClampedArray,
  width: number,
  height: number,
  columns: number,
  roofs: TextLine[],
): Float32Array {
  const hits = new Float32Array(columns).fill(NO_HIT);
  for (let column = 0; column < columns; column++) {
    const start = (column / columns) * width * RAIN_SPAN;
    for (let y = 0; y < height; y++) {
      const x = Math.round(start - RAIN_SLOPE * y);
      if (x < 0) break;
      const isSolid = x < width && alpha[(y * width + x) * 4 + 3] > 128;
      /* Entre deux lettres, l'eau s'arrête à la ligne de base : le nom fait
         toit d'un seul tenant et rien de ce qui est dessous n'est mouillé. */
      const isRoof = roofs.some(
        (line) => Math.round(line.baseline) === y && x >= line.left && x <= line.right,
      );
      if (isSolid || isRoof) {
        hits[column] = y / height;
        break;
      }
    }
  }
  return hits;
}

export interface ImpactMap {
  data: Float32Array;
  columns: number;
}

/** Rouge : impacts sur le nom. Vert : impacts sur la silhouette.
 *  Deux canaux séparés car ces deux plans glissent à des vitesses différentes. */
export function buildImpactMap(
  origin: DOMRect,
  name: HTMLElement,
  figure: HTMLImageElement,
  figureRect: CoverRect,
): ImpactMap {
  const width = Math.max(1, Math.round(origin.width));
  const height = Math.max(1, Math.round(origin.height));
  const columns = Math.min(2048, Math.round(width * RAIN_SPAN));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  const data = new Float32Array(columns * 4).fill(NO_HIT);
  if (!context) return { data, columns };

  const roofs = drawText(context, name, origin);
  const nameHits = traceRays(
    context.getImageData(0, 0, width, height).data, width, height, columns, roofs,
  );

  context.clearRect(0, 0, width, height);
  context.drawImage(figure, figureRect.x, figureRect.y, figureRect.width, figureRect.height);
  const figureHits = traceRays(
    context.getImageData(0, 0, width, height).data, width, height, columns, [],
  );

  for (let column = 0; column < columns; column++) {
    data[column * 4] = nameHits[column];
    data[column * 4 + 1] = figureHits[column];
  }
  return { data, columns };
}
