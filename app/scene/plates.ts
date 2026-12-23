import { Mesh, Program, Triangle, type OGLRenderingContext, type Texture } from "ogl";
import { RIPPLE } from "./chunks";

/* ============================================================
   Le décor : l'image d'origine, rendue vivante sans être modifiée.
   La carte de relief (public/depth/*-relief.png) porte trois masques :
   rouge = proximité, vert = sol mouillé, bleu = silhouette.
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

uniform sampler2D tPlate;
uniform sampler2D tRelief;
uniform vec2 uResolution;
uniform vec4 uPlate;      /* position et taille de l'image, en pixels CSS */
uniform vec2 uLean;       /* regard du visiteur, -1 à 1 */
uniform float uPan;       /* travelling, en pixels CSS */
uniform float uTime;
uniform float uExposure;
uniform float uCharge;
uniform float uRain;
uniform float uFlash;
uniform float uIsNarrow;
uniform float uHold;
uniform vec3 uTorch;      /* lampe de la page 404 : position en pixels, force */

const vec3 GROUND = vec3(.0392, .0549, .0784); /* #0A0E14 */
const vec3 SIGNAL = vec3(.2431, .8118, .6980); /* #3ECFB2 */

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float luminance(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }

${RIPPLE}
void main() {
  vec2 uv = (vPixel - uPlate.xy + vec2(uPan, 0.)) / uPlate.zw;
  vec4 relief = texture(tRelief, clamp(uv, 0., 1.));

  /* Relief : le lointain suit le regard, la silhouette et le sol restent ancrés */
  uv += uLean * (1. - relief.r) * vec2(.0075, .005);

  /* Sol mouillé : le reflet ondule, davantage au premier plan */
  float wet = relief.g;
  float depth = smoothstep(.55, 1., uv.y);
  float swell = sin(uv.y * 260. / (.4 + depth) + uTime * 1.7 + sin(uv.x * 60. + uTime * .6) * 1.6);
  uv.x += wet * swell * (.0007 + .0016 * depth) * (1. + uCharge);

  vec3 color = texture(tPlate, clamp(uv, 0., 1.)).rgb;
  float light = luminance(color);

  /* Une fenêtre fait environ 1/420 de l'image : chacune a sa propre vie */
  vec2 window = floor(uv * vec2(420., 236.));
  float seed = hash(window);

  /* Une fenêtre se reconnaît à son écart avec la lueur qui l'entoure. Sans
     cette comparaison, la brume claire se couvrirait de carrés. */
  vec3 around = textureLod(tPlate, clamp(uv, 0., 1.), 5.).rgb;
  float glowAround = luminance(around);
  float isWindow = smoothstep(.06, .2, light - glowAround);

  /* Allumage : du plus vif au plus sombre. Les fenêtres s'allument une par une,
     en désordre ; la brume, elle, s'éclaire d'un seul mouvement. */
  float source = mix(glowAround, light, isWindow);
  float order = 1. - clamp(pow(source, .42), 0., 1.) + (seed - .62) * .5 * isWindow;
  float progress = uExposure * 1.62 - .2;
  float lit = smoothstep(order - .02, order + mix(.4, .1, isWindow), progress);
  float ignition = isWindow * lit * (1. - smoothstep(order + .1, order + .42, progress));
  color = mix(GROUND + color * .05, color, lit) + color * ignition * .7;

  /* Ville éteinte : on n'en voit que ce que la lampe éclaire */
  vec2 toTorch = (vPixel - uTorch.xy) / uResolution.y;
  float torch = exp(-dot(toTorch, toTorch) * 13.) * uTorch.z;
  color = mix(color, texture(tPlate, clamp(uv, 0., 1.)).rgb * 1.5 + vec3(.012, .016, .016), torch);
  lit = max(lit, torch);

  /* Au repos : les néons respirent, de rares fenêtres s'éteignent */
  float glow = smoothstep(.16, .6, light);
  color *= 1. + .05 * glow * sin(uTime * .9 + uv.x * 11. + uv.y * 5.);
  float isAsleep = step(.90, seed) * smoothstep(.1, .5, sin(uTime * .4 + seed * 900.));
  float canSleep = isWindow * (1. - smoothstep(.45, .7, light)) * (1. - relief.r);
  color = mix(color, around, canSleep * isAsleep * lit * .85);

  /* Temps suspendu : la mise au point passe de la ville aux gouttes */
  vec3 soft = textureLod(tPlate, clamp(uv, 0., 1.), 2.6).rgb;
  color = mix(color, soft * .82, uHold * (1. - relief.r) * .85);

  /* Impacts au sol */
  vec2 cell = vec2((uv.x - .15) * 46., uv.y * 74.) / (.35 + depth * 1.1);
  float rings = ripple(cell, uTime) + ripple(cell * 1.7 + 4.3, uTime * 1.2) * (.5 + uCharge);
  color += SIGNAL * rings * wet * uRain * lit * (.05 + light * .9);

  /* Sous la charge, l'eau en suspension voile le lointain */
  float haze = uCharge * (1. - uHold * .8) * (1. - relief.r) * (1. - uv.y * .55);
  color = mix(color, vec3(.13, .29, .29) * (.35 + light), haze * .42);
  color *= 1. - uCharge * .14;
  color += uFlash * (1. - relief.b) * (color * 1.1 + vec3(.05, .085, .085) * (1. - relief.r * .7));

  /* Le mur sombre se prolonge au-delà du bord droit de l'image */
  color = mix(color, GROUND, smoothstep(.62, .92, uv.x));
  color = mix(color, GROUND, step(1., uv.y));

  /* Voile sous les textes. Même dessin que .hero__veil, sa version sans WebGL. */
  vec2 screen = vPixel / uResolution;
  float shelter = smoothstep(.50, .74, screen.y) * smoothstep(.08, .46, (vPixel.x + uPan) / uResolution.x);
  float veil = mix(shelter * .9, smoothstep(.27, .56, screen.y), uIsNarrow);
  color = mix(color, GROUND, veil);
  /* Le bas de l'image s'enfonce dans la nuit, silhouette comprise */
  color = mix(color, GROUND, smoothstep(.80, .99, screen.y) * .85);
  /* Bandeau de navigation */
  color = mix(color, GROUND, (1. - smoothstep(0., .16, screen.y)) * .62);

  fragColor = vec4(color, 1.);
}`;

export function createPlate(gl: OGLRenderingContext, plate: Texture, relief: Texture) {
  const program = new Program(gl, {
    vertex: VERTEX,
    fragment: FRAGMENT,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tPlate: { value: plate },
      tRelief: { value: relief },
      uResolution: { value: [1, 1] },
      uPlate: { value: [0, 0, 1, 1] },
      uLean: { value: [0, 0] },
      uPan: { value: 0 },
      uTime: { value: 0 },
      uExposure: { value: 1 },
      uCharge: { value: 0 },
      uRain: { value: 0 },
      uFlash: { value: 0 },
      uIsNarrow: { value: 0 },
      uHold: { value: 0 },
      uTorch: { value: [0, 0, 0] },
    },
  });
  const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });
  mesh.frustumCulled = false;
  return mesh;
}
