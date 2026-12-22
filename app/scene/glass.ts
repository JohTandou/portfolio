import { Mesh, Program, Triangle, type OGLRenderingContext, type Texture } from "ogl";
import { PANE, RANDOM, TRIP_VERTEX, WATER } from "./chunks";
import { tripUniforms } from "./trip";

/* ============================================================
   À l'abri : la pluie ne tombe plus, elle coule sur les vitres.
   Un seul shader pour les trois lieux. Il redessine les images de la
   bande à leur place exacte, puis leur rend la vie.
   Masques (public/depth/*-mask.webp) : rouge = vitre, vert = sol
   mouillé, bleu = premier plan.
   ============================================================ */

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

${RANDOM}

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

${WATER}
${PANE}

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
    color += shower(uv, ASPECT) * glass;
    color = throughWater(color, index, uv, ASPECT, uLod, glass);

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
    vertex: TRIP_VERTEX,
    fragment: FRAGMENT,
    depthTest: false,
    depthWrite: false,
    uniforms: { ...tripUniforms(plates, masks), uStep: { value: -1 } },
  });
  const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });
  mesh.frustumCulled = false;
  return mesh;
}
