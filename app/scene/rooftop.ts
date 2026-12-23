import { Mesh, Program, Triangle, type OGLRenderingContext, type Texture } from "ogl";
import { DOWNPOUR, RANDOM, RIPPLE, TRIP_VERTEX } from "./chunks";
import { tripUniforms } from "./trip";

/* ============================================================
   Le dernier trajet : la rue qu'on quitte, la passerelle, puis le toit de
   l'antenne. Tout est dehors, seuls les murs abritent.
   Passerelle : une vraie mise au point, du plus proche au plus lointain.
   Toit : l'abri grandit autour de l'antenne ; le nom se reflète dans l'eau.
   Masques : goals = silhouette, sol mouillé, proximité.
   contact = ciel et ville, sol mouillé.
   ============================================================ */

/** Nombre d'ondes que le visiteur peut laisser dans l'eau en même temps. */
export const DROP_COUNT = 5;

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
in vec2 vPixel;
out vec4 fragColor;

uniform sampler2D tPlate0, tPlate1, tPlate2;
uniform sampler2D tMask0, tMask1, tMask2;
uniform sampler2D tSign;      /* le nom, en négatif sur fond transparent */
uniform vec4 uRects[3];
uniform vec4 uSign;           /* boîte du nom, en pixels CSS dans le cadre */
uniform vec4 uDrops[${DROP_COUNT}];     /* ondes : position, âge, force */
uniform vec2 uResolution;
uniform vec2 uLean;
uniform vec3 uPointer;
uniform vec4 uPower;          /* socle et anneaux de l'antenne */
uniform float uTime;
uniform float uPresence;
uniform float uLod;
uniform float uGrain;
uniform float uFocus;         /* proximité où l'image est nette, de 1 à 0 */
uniform float uAperture;      /* 0 : tout est net */
uniform float uReach;         /* rayon de l'abri, en hauteurs d'image */
uniform float uBeam;
uniform float uSink;

const vec3 GROUND = vec3(.0392, .0549, .0784); /* #0A0E14 */
const vec3 SIGNAL = vec3(.2431, .8118, .6980); /* #3ECFB2 */
const vec3 LAMP = vec3(.9098, .6588, .2196);   /* #E8A838 */
const vec3 INK = vec3(.9020);
const float ASPECT = 1.7768;
const int BRIDGE = 1;
const int ROOF = 2;
const float BRIDGE_WALL = .507;
const float ROOF_WALL = .416;

/* L'antenne, mesurée sur l'image */
const vec2 MAST = vec2(.7395, .700);
const vec3 RING_Y = vec3(.4650, .4175, .3680);
const float RING_RADIUS = .1145;
const float RING_TILT = 7.6;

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

${DOWNPOUR}
${RIPPLE}

/* Cercle de confusion d'un point, en part de la hauteur d'image */
float confusion(float nearness) {
  float gap = abs(nearness - uFocus);
  return smoothstep(.06, .85, gap) * .019 * uAperture;
}

/* Vrai flou d'objectif : chaque point voisin se répand sur son propre cercle.
   Les lumières s'ouvrent en disques, et la silhouette bave sur la ville. */
vec3 throughLens(vec2 uv, float lod) {
  float here = maskOf(BRIDGE, uv).b;
  float own = confusion(here);
  float widest = .019 * uAperture;
  if (widest < .0008) return plate(BRIDGE, uv, lod);
  vec3 sum = plate(BRIDGE, uv, lod);
  float weight = 1.;
  /* Spirale à peine décalée d'un pixel à l'autre : fixe, elle dessinerait des
     stries sur les contours ; au hasard, elle sèmerait du grain */
  float angle = hash(vPixel) * .9;
  for (int i = 1; i <= 52; i++) {
    float radius = sqrt(float(i) / 52.) * widest;
    angle += 2.39996;
    vec2 at = uv + vec2(cos(angle) / ASPECT, sin(angle)) * radius;
    float there = textureLod(tMask1, clamp(at, 0., 1.), 2.6 * uAperture).b;
    float spread = confusion(there);
    /* Un point plus lointain ne déborde pas sur ce qui est devant lui */
    if (there < here) spread = min(spread, own * 1.4);
    float reaches = smoothstep(radius * .72, radius * 1.05, spread);
    vec3 there3 = plate(BRIDGE, at, lod + min(spread * 130., 2.3));
    float glow = luminance(there3);
    float share = reaches * (1. + glow * glow * 26.);
    sum += there3 * share;
    weight += share;
  }
  return sum / weight;
}

/* 0 au pied de l'antenne, 1 sur la paroi de l'abri, davantage dehors */
float shelter(vec2 q) {
  if (uReach < .004) return 99.;
  float height = q.y < 0. ? uReach * 1.24 : uReach * .30;
  return length(vec2(q.x / uReach, q.y / height));
}

/* La pluie éclate sur la paroi : de courtes gerbes, vers l'extérieur */
float crown(vec2 q, float edge) {
  if (q.y > 0. || edge < .985 || edge > 1.35) return 0.;
  float out_ = (edge - 1.) * uReach;
  float along = atan(q.x, -q.y / 1.24) * uReach * 90.;
  float cell = floor(along);
  float seed = hash(vec2(cell, 3.));
  float beat = uTime * 4.2 + seed * 9.;
  if (hash(vec2(cell, floor(beat))) < .38) return 0.;
  float life = fract(beat);
  float side = abs(fract(along) - .5) * 2.;
  float arm = abs(side - life * .8) * .010 + abs(out_ - .020 * life * (1.5 - life));
  return smoothstep(.0045, .0005, arm) * (1. - life);
}

/* Une onde laissée par le visiteur : hauteur de l'eau, puis sa pente */
vec2 wake(vec2 pixel) {
  vec2 slope = vec2(0.);
  for (int i = 0; i < ${DROP_COUNT}; i++) {
    vec4 drop = uDrops[i];
    if (drop.w <= 0.) continue;
    vec2 gap = (pixel - drop.xy) * vec2(1., 2.7);
    float reach = length(gap);
    float front = drop.z * 230.;
    float wave = sin((reach - front) * .085) * exp(-pow((reach - front) / 62., 2.)) * exp(-drop.z * 1.15) * drop.w;
    slope += gap / max(reach, 1.) * wave;
  }
  return slope;
}

void main() {
  int index = vPixel.x < uRects[1].x ? 0 : vPixel.x < uRects[2].x ? 1 : 2;
  vec4 rect = uRects[index];
  vec2 uv = (vPixel - rect.xy) / rect.zw;
  if (index == BRIDGE) {
    /* Changer la mise au point resserre à peine le cadre, comme un vrai objectif */
    float zoom = 1. + .035 * (1. - uFocus) * uAperture * uPresence;
    vec2 anchor = vec2(BRIDGE_WALL, .505);
    uv = anchor + (uv - anchor) / zoom;
  }
  vec3 mask = maskOf(index, clamp(uv, 0., 1.));
  float wet = mask.g * uPresence;
  if (index == BRIDGE) wet *= 1. - mask.r;

  vec2 q = (uv - MAST) * vec2(ASPECT, 1.);
  float dome = index == ROOF ? shelter(q) : 99.;
  float dry = 1. - smoothstep(.97, 1.01, dome);

  /* Le lointain suit le regard, le proche reste ancré */
  float far = index == BRIDGE ? 1. - mask.b : index == ROOF ? mask.r : 0.;
  vec2 sight = uv + uLean * far * uPresence * vec2(.0045, .003);

  float near = smoothstep(.55, 1., uv.y);
  float swell = sin(uv.y * 240. / (.4 + near) + uTime * 1.5 + sin(uv.x * 55. + uTime * .5) * 1.5);
  /* Au sec, l'eau redevient un miroir */
  float calm = 1. - dry * .78;
  vec2 touched = index == ROOF ? wake(vPixel) * wet : vec2(0.);
  sight.x += wet * swell * (.0006 + .0013 * near) * calm;
  sight += touched * vec2(.006, .010);

  vec3 color = index == BRIDGE && uv.x < BRIDGE_WALL + .02 && uAperture * uPresence > .02
    ? mix(plate(index, sight, uLod), throughLens(sight, uLod), min(uPresence * 1.5, 1.))
    : plate(index, sight, uLod);
  float light = luminance(color);
  float warmth = smoothstep(.02, .22, color.r - color.b * .92);

  /* Les lampes respirent, de loin en loin */
  float dip = step(.985, hash(vec2(floor(uTime * 9.), float(index))));
  color *= 1. + warmth * uPresence * (.10 * sin(uTime * 1.3 + uv.x * 9.) - dip * .16);

  float outdoors = index == 0 ? 1.
    : index == BRIDGE ? 1. - smoothstep(BRIDGE_WALL - .05, BRIDGE_WALL, uv.x)
    : smoothstep(ROOF_WALL - .01, ROOF_WALL + .04, uv.x);

  if (index == ROOF) {
    float core = dot(uPower, vec4(.25));
    float alive = uPresence;

    /* Éteinte, l'antenne n'est qu'une charpente : elle attend le message */
    float shaft = exp(-pow(q.x / .062, 2.)) * smoothstep(.72, .60, uv.y) * smoothstep(.05, .22, uv.y);
    float aura = exp(-dot(q * vec2(1., .72) + vec2(0., .22), q * vec2(1., .72) + vec2(0., .22)) * 14.);
    color *= 1. - (1. - core) * alive * max(shaft * .84, aura * .62);
    float filament = exp(-pow(q.x / .0052, 2.)) * smoothstep(.27, .29, uv.y) * smoothstep(.60, .58, uv.y);
    color += (SIGNAL * .5 + .5) * filament * core * core * alive * .55;

    /* Ses reflets au sol s'éteignent avec elle */
    float pool = exp(-pow(q.x / .10, 2.)) * smoothstep(.02, .10, q.y);
    color *= 1. - (1. - core) * alive * pool * .55;

    for (int i = 0; i < 3; i++) {
      float lit = uPower[i + 1];
      vec2 around = vec2(q.x, (uv.y - RING_Y[i]) * RING_TILT);
      float gap = abs(length(around) - RING_RADIUS);
      float band = smoothstep(.022, .006, gap);
      /* Une lueur court sur l'anneau ; elle passe d'un étage à l'autre */
      float turn = atan(around.y, around.x);
      float run = pow(.5 + .5 * cos(turn - uTime * 1.7 - float(i) * 2.1), 6.);
      color *= 1. - band * (1. - lit) * alive * .6;
      color += SIGNAL * lit * alive * (band * (.34 + .8 * run) + exp(-gap * 42.) * .20);
      color += vec3(.7, 1., .95) * lit * alive * smoothstep(.007, .0, gap) * (.35 + .65 * run);
    }
    /* Le socle : premier étage, allumé par le nom */
    vec2 foot = vec2(q.x, (uv.y - .672) * 9.2);
    float rim = abs(length(foot) - .232);
    color += SIGNAL * uPower.x * alive * step(.0, foot.y + .06) * (smoothstep(.010, .001, rim) * .85 + exp(-rim * 34.) * .22);

    /* L'abri : une paroi d'eau repoussée, et son empreinte sèche au sol */
    if (uReach > .004 && uReach < 2.5) {
      float skin = abs(dome - 1.) * uReach;
      float fade = smoothstep(2.4, .5, uReach) * outdoors * alive;
      float above = step(q.y, 0.);
      color += SIGNAL * fade * above * (smoothstep(.0035, .0, skin) * .40 + exp(-skin * 60.) * .10 * dry);
      color += vec3(.72, .98, .93) * crown(q, dome) * fade * 1.25;
      color += SIGNAL * fade * (1. - above) * smoothstep(.006, .0, skin) * .16 * wet;
    }

    /* L'envoi : le faisceau monte, perce les nuages, et l'onde gagne la ville */
    if (uBeam > 0.) {
      float head = mix(.28, -.35, smoothstep(.10, .34, uBeam));
      float inBeam = smoothstep(head, head + .05, uv.y) * smoothstep(.60, .56, uv.y);
      float burst = smoothstep(.12, .3, uBeam) * (1. - smoothstep(.45, 1., uBeam));
      float steady = smoothstep(.3, 1., uBeam);
      float width = .0035 + .013 * burst;
      color += (SIGNAL * .55 + .45) * inBeam * exp(-pow(q.x / width, 2.)) * (burst * .95 + steady * .42) * alive;
      color += SIGNAL * inBeam * exp(-abs(q.x) * mix(34., 20., burst)) * (burst * .34 + steady * .13) * alive;
      vec2 hole = vec2(q.x, (uv.y - .04) * 1.8);
      color += (color * 1.5 + SIGNAL * .12) * mask.r * exp(-dot(hole, hole) * 9.) * (burst * .8 + steady * .28) * alive;
      float travel = (uBeam - .22) * 2.1;
      float ringWave = exp(-pow((length(q * vec2(1., 1.5)) - travel) * 8., 2.)) * step(.22, uBeam) * (1. - uBeam);
      color += (color * 1.1 + SIGNAL * .10) * ringWave * alive * outdoors;
    }
  }

  /* La pluie tombe dehors, jamais sous l'abri */
  float rain = downpour(vPixel) * outdoors * (1. - dry);
  color += vec3(.52, .72, .72) * rain * uPresence * (.35 + light * 1.4);
  vec2 cell = vec2((uv.x - .15) * 46., uv.y * 74.) / (.35 + near * 1.1);
  float rings = ripple(cell, uTime) + ripple(cell * 1.7 + 4.3, uTime * 1.2) * .5;
  if (index > 0) color += SIGNAL * rings * wet * (1. - dry) * (.05 + light * .9);

  if (index == ROOF && uSink > .001) {
    /* Le nom se tient sur le toit, l'eau le renvoie à l'envers */
    vec2 mirrored = vec2(vPixel.x, 2. * (uSign.y + uSign.w) - vPixel.y);
    float below = vPixel.y - uSign.y - uSign.w;
    float depth = clamp(below / uSign.w, 0., 1.4);
    float roll = sin(vPixel.y * .16 / (.6 + depth) + uTime * 1.6 + sin(vPixel.x * .012 + uTime * .5) * 1.6);
    mirrored.x += (roll * (1.2 + 5.5 * depth) + sin(vPixel.y * .5 - uTime * 2.3) * 1.3 * depth) * mix(1., .32, dry);
    mirrored += touched * vec2(26., 38.) / max(wet, .2);
    vec2 at = (mirrored - uSign.xy) / uSign.zw;
    if (below > 0. && at.x > 0. && at.x < 1. && at.y > 0. && at.y < 1.) {
      float ink = textureLod(tSign, at, depth * 1.7).a;
      float fade = pow(1. - clamp(depth / 1.12, 0., 1.), 1.15);
      vec3 tone = mix(INK * .62, SIGNAL * .55 + color, .30 + depth * .4);
      color = mix(color, tone, ink * fade * .84 * uSink * uPresence);
    }
    color += (color * 1.5 + SIGNAL * .10) * clamp(touched.y + touched.x * .4, 0., 1.) * uPresence;
  }

  vec2 toPointer = (vPixel - uPointer.xy) / uResolution.y;
  color *= 1. + exp(-dot(toPointer, toPointer) * 16.) * uPointer.z * uPresence * .45;

  /* Raccords : un montant entre deux villes, l'ombre entre deux murs */
  float mullion = abs(vPixel.x - uRects[1].x) / uRects[1].z;
  float wall = abs(vPixel.x - uRects[2].x) / uRects[1].z;
  color = mix(color, GROUND, 1. - smoothstep(.012, .065, mullion));
  color = mix(color, GROUND, 1. - smoothstep(.03, .22, wall));
  color = mix(GROUND, color, step(0., uv.y) * step(uv.y, 1.));

  fragColor = vec4(color, 1.);
}`;

export function createRooftop(gl: OGLRenderingContext, plates: Texture[], masks: Texture[], sign: Texture) {
  const program = new Program(gl, {
    vertex: TRIP_VERTEX,
    fragment: FRAGMENT,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      ...tripUniforms(plates, masks),
      tSign: { value: sign },
      uSign: { value: [0, 0, 1, 1] },
      uDrops: { value: new Array<number>(DROP_COUNT * 4).fill(0) },
      uPower: { value: [0, 0, 0, 0] },
      uFocus: { value: 1 },
      uAperture: { value: 0 },
      uReach: { value: 0 },
      uBeam: { value: 0 },
      uSink: { value: 0 },
    },
  });
  const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });
  mesh.frustumCulled = false;
  return mesh;
}
