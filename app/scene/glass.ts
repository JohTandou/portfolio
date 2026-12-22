import { Mesh, Program, Triangle, type OGLRenderingContext, type Texture } from "ogl";

/* ============================================================
   À l'abri : la pluie ne tombe plus, elle coule sur les vitres.
   Un seul shader pour les trois lieux. Il redessine les images de la
   bande à leur place exacte, puis leur rend la vie.
   Masques (public/depth/*-mask.webp) : rouge = vitre, vert = sol
   mouillé, bleu = premier plan.
   ============================================================ */

const VERTEX = /* glsl */ `#version 300 es
in vec2 uv;
in vec2 position;
uniform vec2 uResolution;
out vec2 vPixel;
void main() {
  vPixel = vec2(uv.x, 1. - uv.y) * uResolution;
  gl_Position = vec4(position, 0., 1.);
}`;

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
in vec2 vPixel;
out vec4 fragColor;

uniform sampler2D tPlate0;
uniform sampler2D tPlate1;
uniform sampler2D tPlate2;
uniform sampler2D tMask0;
uniform sampler2D tMask1;
uniform sampler2D tMask2;
uniform vec4 uRects[3];
uniform vec2 uResolution;
uniform vec2 uLean;
uniform vec3 uPointer;    /* x, y en pixels CSS, puis présence */
uniform float uTime;
uniform float uPresence;
uniform float uStep;      /* mission lue : une lampe par mission */
uniform float uLod;       /* niveau de détail des images à cette taille */
uniform float uGrain;     /* taille des gouttes, en part de la hauteur */

const vec3 GROUND = vec3(.0392, .0549, .0784); /* #0A0E14 */
const float ASPECT = 1.7768;

/* Les cinq lampes du couloir, de la plus proche à la plus lointaine */
const vec3 LAMPS[5] = vec3[5](
  vec3(.2380, .7200, .060), vec3(.3255, .6630, .044), vec3(.3725, .6320, .030),
  vec3(.3960, .6150, .020), vec3(.4140, .6050, .015)
);

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
vec3 hash3(vec2 p) { return vec3(hash(p), hash(p + 17.3), hash(p + 41.7)); }
float luminance(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }

vec3 plate(int index, vec2 uv, float lod) {
  uv = clamp(uv, vec2(.001), vec2(.999));
  if (index == 0) return textureLod(tPlate0, uv, lod).rgb;
  if (index == 1) return textureLod(tPlate1, uv, lod).rgb;
  return textureLod(tPlate2, uv, lod).rgb;
}
vec3 maskOf(int index, vec2 uv) {
  if (index == 0) return textureLod(tMask0, uv, 0.).rgb;
  if (index == 1) return textureLod(tMask1, uv, 0.).rgb;
  return textureLod(tMask2, uv, 0.).rgb;
}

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

void main() {
  /* À quel lieu appartient ce pixel ? */
  int index = vPixel.x < uRects[1].x ? 0 : vPixel.x < uRects[2].x ? 1 : 2;
  vec4 rect = uRects[index];
  vec2 uv = (vPixel - rect.xy) / rect.zw;
  vec3 mask = maskOf(index, clamp(uv, 0., 1.));
  float glass = mask.r * uPresence;
  float wet = mask.g * uPresence;

  /* La ville derrière la vitre suit le regard ; la pièce ne bouge pas */
  vec2 sight = uv + uLean * glass * vec2(.0042, .003);

  /* Le sol mouillé ondule */
  float near = smoothstep(.55, 1., uv.y);
  float swell = sin(uv.y * 240. / (.4 + near) + uTime * 1.5 + sin(uv.x * 55. + uTime * .5) * 1.5);
  sight.x += wet * swell * (.0006 + .0013 * near);

  vec3 color = plate(index, sight, uLod);

  if (glass > .01) {
    /* Averse au-dehors : de fines lignes, à peine plus claires que la nuit */
    vec2 veil = vec2(uv.x * ASPECT * 150. + uv.y * 9., uv.y * 2.6);
    float line = hash(vec2(floor(veil.x), 1.));
    float gust = fract(veil.y - uTime * (1.5 + line) + line * 7.);
    float streak = smoothstep(.5, .1, abs(fract(veil.x) - .5)) * smoothstep(.0, .5, gust) * smoothstep(1., .8, gust);
    color += vec3(.30, .46, .46) * streak * step(.72, line) * glass * .11;

    /* L'eau sur la vitre plie la lumière : sa pente dévie le regard */
    vec2 pane = uv * vec2(ASPECT, 1.);
    float here = water(pane);
    vec2 stepBy = vec2(.0011, 0.);
    vec2 slope = vec2(water(pane + stepBy.xy) - here, water(pane + stepBy.yx) - here);
    float body = clamp(here, 0., 1.);
    vec3 bent = plate(index, uv - slope * vec2(.09, .15), uLod + .6);
    float rim = clamp(-slope.y * 2.2 - slope.x * .6, 0., 1.);
    vec3 bead = bent * (1.05 + rim * .7) + vec3(.55, .74, .74) * pow(rim, 3.) * .35;
    bead *= 1. - clamp(slope.y * 1.3, 0., .55);
    color = mix(color, bead, smoothstep(.02, .3, body) * glass);

    /* De rares fenêtres clignotent au loin */
    vec2 grid = uv * vec2(180., 101.);
    float seed = hash(floor(grid));
    float lit = smoothstep(.3, .7, luminance(color)) * smoothstep(.5, .1, length(fract(grid) - .5));
    color *= 1. - lit * step(.9, seed) * smoothstep(-.2, .8, sin(uTime * .5 + seed * 700.)) * .45 * glass;
  }

  /* Lampes : une par mission, celle qu'on lit s'allume */
  float warmth = smoothstep(.02, .22, color.r - color.b * .92);
  if (index == 1) {
    float focus = 0.;
    float others = 0.;
    for (int i = 0; i < 5; i++) {
      vec2 gap = (uv - LAMPS[i].xy) * vec2(ASPECT, 1.) / LAMPS[i].z;
      /* La flaque de lumière s'étire vers le bas, avec le reflet */
      gap.y = gap.y > 0. ? gap.y * .24 : gap.y;
      float pool = exp(-dot(gap, gap) * 1.6);
      float chosen = 1. - smoothstep(.25, .85, abs(uStep - float(i)));
      focus += pool * chosen;
      others += pool * (1. - chosen);
    }
    focus *= uPresence;
    color *= 1. - clamp(others, 0., 1.) * warmth * .72 * uPresence;
    color += color * focus * (1.1 + warmth * 1.6) + vec3(.91, .66, .22) * focus * .075;
  } else {
    /* Les autres lampes respirent, comme sur une alimentation un peu lasse */
    float dip = step(.985, hash(vec2(floor(uTime * 9.), float(index))));
    color *= 1. + warmth * uPresence * (.10 * sin(uTime * 1.3 + uv.x * 9.) - dip * .16);
  }

  /* Le curseur porte une faible lumière : le mur et le sol y répondent */
  vec2 toPointer = (vPixel - uPointer.xy) / uResolution.y;
  color *= 1. + exp(-dot(toPointer, toPointer) * 16.) * uPointer.z * uPresence * .55;

  /* Raccord par la vitre : un montant passe entre les deux premiers lieux */
  color = mix(color, GROUND, 1. - smoothstep(.012, .065, abs(vPixel.x - uRects[1].x) / uRects[0].z));
  /* Raccord par le mur : les deux côtés sombres n'en font qu'un */
  color = mix(color, GROUND, 1. - smoothstep(.04, .20, abs(vPixel.x - uRects[2].x) / uRects[0].z));
  color = mix(GROUND, color, step(0., uv.y) * step(uv.y, 1.));

  fragColor = vec4(color, 1.);
}`;

export function createGlass(gl: OGLRenderingContext, plates: Texture[], masks: Texture[]) {
  const program = new Program(gl, {
    vertex: VERTEX,
    fragment: FRAGMENT,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tPlate0: { value: plates[0] },
      tPlate1: { value: plates[1] },
      tPlate2: { value: plates[2] },
      tMask0: { value: masks[0] },
      tMask1: { value: masks[1] },
      tMask2: { value: masks[2] },
      /* Tableau simple : OGL ignore les tableaux typés pour les uniforms indexés */
      uRects: { value: new Array<number>(12).fill(1) },
      uResolution: { value: [1, 1] },
      uLean: { value: [0, 0] },
      uPointer: { value: [0, 0, 0] },
      uTime: { value: 0 },
      uPresence: { value: 0 },
      uStep: { value: -1 },
      uLod: { value: 0 },
      uGrain: { value: 14 },
    },
  });
  const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });
  mesh.frustumCulled = false;
  return mesh;
}
