/* Dates des données (« 06/2024 ») écrites comme on les dit. */

const MONTHS = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];

function parse(date: string) {
  const [month, year] = date.split("/").map(Number);
  return { month: MONTHS[month - 1], year };
}

export function formatPeriod(start: string, end: string | null): string {
  const from = parse(start);
  if (!end) return `depuis ${from.month} ${from.year}`;
  const to = parse(end);
  /* L'année commune n'est dite qu'une fois */
  const first = from.year === to.year ? from.month : `${from.month} ${from.year}`;
  return `${first} à ${to.month} ${to.year}`;
}

/** « 02/2026 → EN COURS » ou « 01/2022 → 03/2023 ». */
export function formatTimeline(timeline: string): string {
  const [start, end] = timeline.split(" → ");
  return formatPeriod(start, /^\d/.test(end) ? end : null);
}
