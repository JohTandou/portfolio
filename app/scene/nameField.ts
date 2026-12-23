import { drawText } from "./obstacles";

/* ============================================================
   Le nom, préparé pour la lumière. Pour chaque point d'une lettre, on
   mesure sa distance au bord : le shader en tire l'arrondi du métal.
   Le <h1> reste le vrai texte ; ceci n'en est que la matière.
   ============================================================ */

/** Largeur du biseau, en fraction du corps de texte. */
const BEVEL = 0.024;
const FAR = 1e12;

export interface NameField {
  /** RGBA : couverture de la lettre, distance au bord (0 à 1), vide, vide. */
  data: Float32Array;
  columns: number;
  rows: number;
  /** Position et taille en pixels CSS, dans l'emplacement de la scène. */
  box: [number, number, number, number];
  fontSize: number;
  /** Angle bas du nom, d'où l'eau s'écoule, en pixels CSS. */
  eaves: [number, number];
}

/** Transformée de distance exacte sur une ligne (Felzenszwalb et Huttenlocher). */
function distanceAlong(
  source: Float32Array, length: number, hull: Int32Array, edges: Float32Array, result: Float32Array,
) {
  let last = 0;
  hull[0] = 0;
  edges[0] = -FAR;
  edges[1] = FAR;
  for (let q = 1; q < length; q++) {
    let cross: number;
    do {
      const v = hull[last];
      cross = (source[q] + q * q - (source[v] + v * v)) / (2 * q - 2 * v);
    } while (cross <= edges[last] && --last >= 0);
    last += 1;
    hull[last] = q;
    edges[last] = cross;
    edges[last + 1] = FAR;
  }
  last = 0;
  for (let q = 0; q < length; q++) {
    while (edges[last + 1] < q) last += 1;
    const v = hull[last];
    result[q] = (q - v) * (q - v) + source[v];
  }
}

/** Distance de chaque pixel intérieur au bord le plus proche, en pixels. */
export function distanceToEdge(coverage: Float32Array, columns: number, rows: number): Float32Array {
  const field = new Float32Array(coverage.length);
  for (let i = 0; i < field.length; i++) field[i] = coverage[i] > 0.5 ? FAR : 0;

  const longest = Math.max(columns, rows);
  const line = new Float32Array(longest);
  const result = new Float32Array(longest);
  const hull = new Int32Array(longest + 1);
  const edges = new Float32Array(longest + 2);

  for (let x = 0; x < columns; x++) {
    for (let y = 0; y < rows; y++) line[y] = field[y * columns + x];
    distanceAlong(line, rows, hull, edges, result);
    for (let y = 0; y < rows; y++) field[y * columns + x] = result[y];
  }
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) line[x] = field[y * columns + x];
    distanceAlong(line, columns, hull, edges, result);
    for (let x = 0; x < columns; x++) field[y * columns + x] = Math.sqrt(result[x]);
  }
  return field;
}

/** Adoucit les marches d'escalier laissées par le seuil de la distance. */
function smooth(field: Float32Array, columns: number, rows: number): Float32Array {
  let source = field;
  for (const step of [1, columns, 1, columns]) {
    const result = new Float32Array(source.length);
    for (let i = 0; i < source.length; i++) {
      const before = source[Math.max(i - step, 0)];
      const after = source[Math.min(i + step, source.length - 1)];
      result[i] = source[i] * 0.5 + (before + after) * 0.25;
    }
    source = result;
  }
  return source;
}

export function buildNameField(origin: DOMRect, name: HTMLElement, density: number): NameField | null {
  const bounds = name.getBoundingClientRect();
  const fontSize = parseFloat(getComputedStyle(name).fontSize);
  /* L'interligne est plus serré que les lettres : on élargit la zone lue */
  const margin = fontSize * 0.16;
  const x = bounds.left - origin.left - margin;
  const y = bounds.top - origin.top - margin;
  const width = bounds.width + margin * 2;
  const height = bounds.height + margin * 2;
  const columns = Math.round(width * density);
  const rows = Math.round(height * density);

  const canvas = document.createElement("canvas");
  canvas.width = columns;
  canvas.height = rows;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context || !columns || !rows) return null;
  context.setTransform(density, 0, 0, density, -x * density, -y * density);
  drawText(context, name, origin);

  const pixels = context.getImageData(0, 0, columns, rows).data;
  const coverage = new Float32Array(columns * rows);
  let lastColumn = 0;
  let lastRow = 0;
  for (let i = 0; i < coverage.length; i++) {
    coverage[i] = pixels[i * 4 + 3] / 255;
    if (coverage[i] < 0.5) continue;
    lastColumn = Math.max(lastColumn, i % columns);
    lastRow = Math.floor(i / columns);
  }
  const distance = smooth(distanceToEdge(coverage, columns, rows), columns, rows);

  const bevel = fontSize * BEVEL * density;
  const data = new Float32Array(coverage.length * 4);
  for (let i = 0; i < coverage.length; i++) {
    data[i * 4] = coverage[i];
    data[i * 4 + 1] = Math.min(distance[i] / bevel, 1);
  }
  return { data, columns, rows, box: [x, y, width, height], fontSize, eaves: [x + lastColumn / density, y + lastRow / density] };
}
