import { Mesh, Program, Triangle, type OGLRenderingContext, type Texture } from "ogl";
import { PANE, RANDOM, TRIP_VERTEX, WATER } from "./chunks";
import { tripUniforms } from "./trip";

/* ============================================================
   Le second trajet : l'atelier qu'on quitte, la salle de réunion, la
   salle des machines, le hall, puis la rue. La pluie reste derrière les
   vitres jusqu'au hall, et retombe sur nous dans la rue.
   Masques (public/depth/*-mask.webp) : rouge = vitre, vert = sol
   mouillé, bleu = baies de serveurs.
   ============================================================ */

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
in vec2 vPixel;
out vec4 fragColor;

uniform sampler2D tPlate0, tPlate1, tPlate2, tPlate3, tPlate4;
uniform sampler2D tMask0, tMask1, tMask2, tMask3, tMask4;
uniform vec4 uRects[5];
uniform vec4 uLenses[3];  /* les viseurs, en pixels CSS dans le cadre */
uniform vec2 uResolution;
uniform vec2 uLean;
uniform vec3 uPointer;
uniform float uTime;
uniform float uPresence;
uniform float uLod;
uniform float uGrain;
uniform float uSpeech;    /* qui parle : un éclairage par prise de parole */
uniform float uSignal;    /* un outil vient d'être branché */
uniform float uBeat;      /* temps fort de la boucle */
uniform float uFocus;     /* mise au point par les viseurs */

const vec3 GROUND = vec3(.0392, .0549, .0784); /* #0A0E14 */
const vec3 SIGNAL = vec3(.2431, .8118, .6980); /* #3ECFB2 */
const float ASPECT = 1.7768;
const int MEETING = 1;
const int SERVERS = 2;
const int STREET = 4;

/* Quatre places autour de la table, puis la constellation au mur */
const vec4 SEATS[5] = vec4[5](
  vec4(.170, .565, .075, .130), vec4(.247, .545, .060, .110), vec4(.331, .520, .058, .120),
  vec4(.402, .560, .070, .125), vec4(.128, .375, .090, .190)
);

/* Un plan par prise de parole : on avance dans la salle d'un orateur à
   l'autre, puis on recule pour la constellation */
const float SHOTS[5] = float[5](1.14, 1.32, 1.52, 1.74, 1.02);
/* Arête du mur de la salle, en part de l'image */
const float MEETING_WALL = .528;

${RANDOM}

vec3 plate(int index, vec2 uv, float lod) {
  uv = clamp(uv, vec2(.001), vec2(.999));
  if (index == 0) return textureLod(tPlate0, uv, lod).rgb;
  if (index == 1) return textureLod(tPlate1, uv, lod).rgb;
  if (index == 2) return textureLod(tPlate2, uv, lod).rgb;
  if (index == 3) return textureLod(tPlate3, uv, lod).rgb;
  return textureLod(tPlate4, uv, lod).rgb;
}
vec3 maskOf(int index, vec2 uv) {
  if (index == 0) return textureLod(tMask0, uv, 0.).rgb;
  if (index == 1) return textureLod(tMask1, uv, 0.).rgb;
  if (index == 2) return textureLod(tMask2, uv, 0.).rgb;
  if (index == 3) return textureLod(tMask3, uv, 0.).rgb;
  return textureLod(tMask4, uv, 0.).rgb;
}

${WATER}
${PANE}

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

/* 1 dans un viseur, 0 dehors */
float inLens(vec4 lens) {
  vec2 inside = step(lens.xy, vPixel) * step(vPixel, lens.xy + lens.zw);
  return inside.x * inside.y;
}

/* La pluie éclate sur le bord haut d'un viseur : ce qu'il cadre reste au sec */
float splash(vec4 lens) {
  float rise = lens.y - vPixel.y;
  float along = step(lens.x, vPixel.x) * step(vPixel.x, lens.x + lens.z);
  if (rise < 0. || rise > 14. || along < .5) return 0.;
  /* Une couronne : deux gerbes qui s'écartent en retombant */
  vec2 cell = vec2(floor(vPixel.x / 17.), floor(uTime * 5. + hash(vec2(floor(vPixel.x / 17.), 4.)) * 9.));
  if (hash(cell + 7.1) < .45) return 0.;
  float life = fract(uTime * 5. + hash(vec2(cell.x, 4.)) * 9.);
  float centre = (cell.x + .3 + hash(cell) * .4) * 17.;
  float spread = 1.2 + life * 6.;
  float height = 11. * life * (1.35 - life) + 1.;
  float arm = length(vec2(abs(vPixel.x - centre) - spread, rise - height));
  return (smoothstep(1.7, .3, arm) + smoothstep(3., 0., length(vec2(vPixel.x - centre, rise))) * .7) * (1. - life);
}

void main() {
  int index = 0;
  for (int i = 1; i < 5; i++) if (vPixel.x >= uRects[i].x) index = i;
  vec4 rect = uRects[index];
  vec2 uv = (vPixel - rect.xy) / rect.zw;
  float zoom = 1.;
  if (index == MEETING) {
    /* La caméra s'approche de celui qui parle, et glisse de l'un à l'autre */
    float turn = clamp(uSpeech, 0., 4.);
    int speaker = int(turn);
    int following = min(speaker + 1, 4);
    float shot = mix(SHOTS[speaker], SHOTS[following], fract(turn));
    zoom = mix(1., shot, smoothstep(-1., 0., uSpeech) * uPresence);
    /* L'arête du mur ne bouge pas : le texte est posé juste après */
    vec2 anchor = vec2(MEETING_WALL, mix(SEATS[speaker].y, SEATS[following].y, fract(turn)));
    uv = anchor + (uv - anchor) / zoom;
  }
  vec3 mask = maskOf(index, clamp(uv, 0., 1.));
  float glass = mask.r * uPresence;
  float wet = mask.g * uPresence;

  float lens = 0.;
  float burst = 0.;
  for (int i = 0; i < 3; i++) {
    lens = max(lens, inLens(uLenses[i]));
    burst = max(burst, splash(uLenses[i]));
  }
  float isStreet = index == STREET ? uPresence : 0.;
  /* Hors des viseurs, la rue perd le point */
  float blur = isStreet * uFocus * (1. - lens);

  vec2 sight = uv + uLean * glass * vec2(.0042, .003);
  float near = smoothstep(.55, 1., uv.y);
  float swell = sin(uv.y * 240. / (.4 + near) + uTime * 1.5 + sin(uv.x * 55. + uTime * .5) * 1.5);
  sight.x += wet * swell * (.0006 + .0013 * near) * (1. + uBeat * 3. * isStreet);

  float lod = max(0., uLod - log2(zoom));
  vec3 color = plate(index, sight, lod + blur * 2.8);

  if (glass > .01) {
    color += shower(uv, ASPECT) * glass;
    color = throughWater(color, index, uv, ASPECT, lod, glass);
  }

  float light = luminance(color);
  float warmth = smoothstep(.02, .22, color.r - color.b * .92);

  if (index == MEETING) {
    /* Celui qui parle prend la lumière de la table, les autres s'effacent */
    float focus = 0.;
    float others = 0.;
    for (int i = 0; i < 5; i++) {
      vec2 gap = (uv - SEATS[i].xy) / SEATS[i].zw;
      float pool = exp(-dot(gap, gap) * 1.3);
      float chosen = 1. - smoothstep(.2, .8, abs(uSpeech - float(i)));
      focus += pool * chosen;
      others += pool * (1. - chosen);
    }
    focus *= uPresence;
    color *= 1. - clamp(others, 0., 1.) * .62 * (1. - focus) * uPresence;
    /* La vitre derrière lui brille déjà : elle ne prend pas plus de lumière */
    color += color * focus * (1.9 + warmth * 1.4) * (1. - smoothstep(.1, .42, light) * .88) + vec3(.91, .66, .22) * focus * .05;
    /* La table respire, et bat à chaque changement d'orateur */
    vec2 table = (uv - vec2(.285, .605)) / vec2(.11, .045);
    float turn = 1. - abs(fract(uSpeech + .5) - .5) * 2.;
    color += color * exp(-dot(table, table)) * warmth * uPresence * (.5 + .22 * sin(uTime * 1.7) + turn * .8);
    /* Le mur sombre est laqué : la ville s'y reflète et s'éteint, au lieu de
       s'arrêter net sur l'arête */
    float beyond = uv.x - MEETING_WALL;
    if (beyond > 0.) {
      vec3 mirrored = plate(MEETING, vec2(MEETING_WALL - beyond * 1.15, uv.y), uLod + 4.5);
      color += mirrored * smoothstep(0., .012, beyond) * exp(-beyond * 15.) * .42 * uPresence;
    }
  } else if (index == SERVERS) {
    /* Les baies travaillent : chaque diode a son rythme */
    vec2 diode = floor(uv * vec2(420., 236.));
    float seed = hash(diode);
    float isOff = step(.55, hash(diode + floor(uTime * (1.5 + seed * 5.))));
    color *= 1. - mask.b * uPresence * isOff * smoothstep(.12, .4, light) * .55;
    /* Un outil branché envoie une onde depuis le fond de la salle */
    float reach = length((uv - vec2(.543, .52)) * vec2(ASPECT, 1.5));
    float front = (1. - uSignal) * 1.5;
    float wave = exp(-pow((reach - front) * 7., 2.)) * step(.001, uSignal) * uPresence;
    /* Elle ne court que sur ce qui luit déjà : un mur noir reste noir */
    color += (color * 1.1 + SIGNAL * .12) * wave * smoothstep(.07, .3, light) * (1. - smoothstep(.55, .95, light));
    color += color * wet * smoothstep(.12, .5, light) * (.18 * sin(uTime * 1.1 - uv.y * 30.) + .1);
  } else {
    float dip = step(.985, hash(vec2(floor(uTime * 9.), float(index))));
    color *= 1. + warmth * uPresence * (.10 * sin(uTime * 1.3 + uv.x * 9.) - dip * .16);
  }

  if (index == STREET) {
    /* La boucle fait battre les enseignes et le sol */
    color += color * uBeat * uPresence * (smoothstep(.08, .5, light) * 1.1 + wet * .8);
    float rain = downpour(vPixel) * (1. - lens * uFocus);
    color += vec3(.52, .72, .72) * rain * uPresence * (.35 + light * 1.4 + uFocus * .15);
    color += vec3(.62, .85, .82) * burst * uFocus * uPresence * .55;
  }

  vec2 toPointer = (vPixel - uPointer.xy) / uResolution.y;
  color *= 1. + exp(-dot(toPointer, toPointer) * 16.) * uPointer.z * uPresence * .55;

  /* Raccords : un montant là où deux villes se touchent, l'ombre là où deux
     murs n'en font qu'un. Mêmes places que dans voyage.css. */
  for (int i = 1; i < 5; i++) {
    float gap = abs(vPixel.x - uRects[i].x) / rect.z;
    bool isWall = i == 2 || i == 4;
    color = mix(color, GROUND, 1. - (isWall ? smoothstep(.03, .22, gap) : smoothstep(.012, .065, gap)));
  }
  color = mix(GROUND, color, step(0., uv.y) * step(uv.y, 1.));

  fragColor = vec4(color, 1.);
}`;

export function createDistrict(gl: OGLRenderingContext, plates: Texture[], masks: Texture[]) {
  const program = new Program(gl, {
    vertex: TRIP_VERTEX,
    fragment: FRAGMENT,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      ...tripUniforms(plates, masks),
      uLenses: { value: new Array<number>(12).fill(0) },
      uSpeech: { value: -1 },
      uSignal: { value: 0 },
      uBeat: { value: 0 },
      uFocus: { value: 0 },
    },
  });
  const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });
  mesh.frustumCulled = false;
  return mesh;
}
