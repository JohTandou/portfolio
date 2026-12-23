/* Morceaux de GLSL partagés par les scènes des deux trajets. */

export const TRIP_VERTEX = /* glsl */ `#version 300 es
in vec2 uv;
in vec2 position;
uniform vec2 uResolution;
out vec2 vPixel;
void main() {
  vPixel = vec2(uv.x, 1. - uv.y) * uResolution;
  gl_Position = vec4(position, 0., 1.);
}`;

/** Hasard et luminance. */
export const RANDOM = /* glsl */ `
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
vec3 hash3(vec2 p) { return vec3(hash(p), hash(p + 17.3), hash(p + 41.7)); }
float luminance(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }
`;

/** Eau sur une vitre. Demande RANDOM, uTime et uGrain. */
export const WATER = /* glsl */ `
/* Épaisseur d'eau en un point de la vitre. p.y vaut 1 sur la hauteur de l'image. */
float water(vec2 p) {
  float depth = 0.;

  /* Gouttes posées : elles grossissent, puis s'évaporent */
  vec2 grid = p * uGrain;
  vec2 id = floor(grid);
  vec3 seed = hash3(id);
  float life = fract(uTime * .035 * (.4 + seed.z) + seed.x * 9.);
  float size = .05 + .17 * seed.y * seed.y * smoothstep(0., .25, life) * smoothstep(1., .8, life);
  vec2 away = (fract(grid) - .5 - (seed.xz - .5) * .62) * vec2(1., .84);
  depth += smoothstep(size, size * .15, length(away)) * step(.35, seed.z);

  /* Coulures : la goutte s'accroche, cède, file, et laisse un chapelet */
  vec2 lane = p * vec2(uGrain * .72, uGrain * .17);
  float column = floor(lane.x);
  float habit = hash(vec2(column, 3.7));
  lane.y -= uTime * .02 * (.5 + habit) + habit * 11.;
  float row = floor(lane.y);
  vec3 trait = hash3(vec2(column, row));
  float clock = fract(uTime * .07 * (.5 + trait.x) + trait.y);
  float fall = smoothstep(.10, .24, clock) * .3 + smoothstep(.42, .50, clock) * .2 + smoothstep(.66, .92, clock) * .5;
  float shown = step(.52, trait.z) * smoothstep(0., .06, clock) * smoothstep(1., .94, clock);
  float wander = sin(p.y * 17. + habit * 40.) * .09 + (trait.x - .5) * .5;
  vec2 cell = fract(lane) - vec2(.5 + wander, .08 + fall * .82);
  vec2 stretch = vec2(1., .72 / .17);
  float bead = length(cell * vec2(1., 3.4));
  depth += smoothstep(.17, .03, bead) * shown;
  float isAbove = smoothstep(.02, -.04, cell.y) * smoothstep(-.9 * fall - .02, -.05, cell.y);
  float pearl = fract(p.y * uGrain * 1.9) - .5;
  float trail = smoothstep(.055, .01, length(vec2(cell.x, pearl * .2)) - .012);
  depth += trail * isAbove * shown * .55;
  return depth;
}
`;

/** L'eau plie la lumière : sa pente dévie le regard. Demande WATER, et une
 *  fonction plate(int, vec2, float) qui lit l'image. */
export const PANE = /* glsl */ `
vec3 throughWater(vec3 color, int index, vec2 uv, float aspect, float lod, float glass) {
  vec2 pane = uv * vec2(aspect, 1.);
  float here = water(pane);
  vec2 stepBy = vec2(.0011, 0.);
  vec2 slope = vec2(water(pane + stepBy.xy) - here, water(pane + stepBy.yx) - here);
  float body = clamp(here, 0., 1.);
  vec3 bent = plate(index, uv - slope * vec2(.09, .15), lod + .6);
  float rim = clamp(-slope.y * 2.2 - slope.x * .6, 0., 1.);
  vec3 bead = bent * (1.05 + rim * .7) + vec3(.55, .74, .74) * pow(rim, 3.) * .35;
  bead *= 1. - clamp(slope.y * 1.3, 0., .55);
  return mix(color, bead, smoothstep(.02, .3, body) * glass);
}

/* Averse au-dehors : de fines lignes, à peine plus claires que la nuit */
vec3 shower(vec2 uv, float aspect) {
  vec2 veil = vec2(uv.x * aspect * 150. + uv.y * 9., uv.y * 2.6);
  float line = hash(vec2(floor(veil.x), 1.));
  float gust = fract(veil.y - uTime * (1.5 + line) + line * 7.);
  float streak = smoothstep(.5, .1, abs(fract(veil.x) - .5)) * smoothstep(.0, .5, gust) * smoothstep(1., .8, gust);
  return vec3(.30, .46, .46) * streak * step(.72, line) * .11;
}
`;

/** Averse en plein air. Demande RANDOM, uTime et uResolution. */
export const DOWNPOUR = /* glsl */ `
/* Averse en plein air : trois rideaux, du plus lointain au plus proche */
float downpour(vec2 pixel) {
  float total = 0.;
  for (int i = 0; i < 3; i++) {
    float near = float(i) * .5;
    vec2 p = pixel / uResolution.y;
    p.x += p.y * (.035 + near * .02);
    vec2 lane = vec2(p.x * mix(210., 74., near), p.y * mix(2.6, 1.05, near));
    float column = floor(lane.x);
    float trait = hash(vec2(column, near + 2.3));
    lane.y -= uTime * mix(2.4, 2.9, near) * (.8 + trait * .4) - trait * 9.;
    float drop = hash(vec2(column, floor(lane.y) + near * 31.));
    float along = fract(lane.y);
    float body = smoothstep(1. - mix(.16, .24, near), .97, along) * smoothstep(1., .985, along);
    float slim = smoothstep(.5, .12, abs(fract(lane.x) - .5));
    total += body * slim * step(.62, drop) * mix(.16, .34, near);
  }
  return total;
}
`;

/** Impacts sur un sol mouillé. Demande hash(). */
export const RIPPLE = /* glsl */ `
/* Onde laissée par une goutte dans une case du sol */
float ripple(vec2 cell, float time) {
  vec2 id = floor(cell);
  float seed = hash(id);
  float cycle = time * (.55 + seed * .5) + seed * 7.;
  float life = fract(cycle);
  vec2 centre = (vec2(hash(id + floor(cycle)), hash(id + 9.1 + floor(cycle))) - .5) * .5;
  float radius = length(fract(cell) - .5 - centre);
  return smoothstep(.045, 0., abs(radius - life * .36)) * (1. - life);
}
`;

/** Lumière propre à un lieu : les images se ressemblent, l'éclairage les
 *  distingue. Teintes de la palette, à luminosité égale. Demande RANDOM. */
export const LIGHTING = /* glsl */ `
const vec3 AMBER = vec3(.9098, .6588, .2196);  /* #E8A838 */
const vec3 TEAL = vec3(.2431, .8118, .6980);   /* #3ECFB2 */
const vec3 SILVER = vec3(.7843, .8353, .9020);
vec3 relight(vec3 color, vec3 tint, float amount) {
  float light = luminance(color);
  return mix(color, tint * light / luminance(tint), amount * uPresence * (1. - .5 * smoothstep(.35, .85, light)));
}
`;
