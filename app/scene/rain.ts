import { Geometry, Mesh, Program, type OGLRenderingContext, type Texture } from "ogl";
import { RAIN_SLOPE, RAIN_SPAN } from "./obstacles";

/* ============================================================
   La pluie. Toute la trajectoire d'une goutte se calcule dans le shader
   de sommets, à partir de son seul numéro : le processeur n'envoie que
   le temps et le nombre. C'est ce qui permet d'en dessiner 120 000.
   Un seul tracé pour toutes, sans instances : des milliers d'instances
   de quatre sommets écroulent les machines sans carte graphique.
   ============================================================ */

const VERTEX = /* glsl */ `#version 300 es
const vec2 CORNERS[6] = vec2[6](
  vec2(0., 0.), vec2(1., 0.), vec2(0., 1.), vec2(0., 1.), vec2(1., 0.), vec2(1., 1.));
uniform sampler2D tImpacts;
uniform vec2 uResolution;
uniform vec2 uShift;       /* glissement du nom et de la silhouette, en pixels */
uniform vec3 uPointer;     /* position et rayon de l'abri que forme le curseur */
uniform vec2 uEaves;      /* bout du toit : angle bas du nom, en pixels */
uniform vec2 uGround;      /* hauteur du sol, du plus loin au plus proche */
uniform float uTime;
uniform float uCharge;
uniform float uExposure;
uniform float uHold;       /* 1 : temps suspendu, chaque trait devient une perle */
uniform vec2 uLean;
out vec2 vCorner;
out vec2 vCentre;
out float vHold;
out float vLens;             /* 0 éclat, 1 lentille nette, 2 tache floue */
out float vAlpha;
out float vIsSplash;

/* PCG : un hash à base de sinus empile les gouttes au-delà de 50 000
   instances, et la densité affichée deviendrait mensongère. */
uint pcg(uint v) {
  uint s = v * 747796405u + 2891336453u;
  uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return (w >> 22u) ^ w;
}
float random(uint a, uint b) { return float(pcg(a + pcg(b))) / 4294967295.; }

float impact(float column, float shift, int channel) {
  float at = (column - shift) / (uResolution.x * ${RAIN_SPAN.toFixed(3)});
  if (at < 0. || at >= 1.) return 1.;
  return texture(tImpacts, vec2(at, .5))[channel];
}

void main() {
  uint id = uint(gl_VertexID / 6);
  vec2 corner = CORNERS[gl_VertexID % 6];
  float drift = random(id, 2u);
  float near = random(id, 3u);
  float depth = .35 + .65 * near * near;

  float speed = (1500. + 900. * depth) / uResolution.y;
  float period = 1.35 + drift * .5;
  float cycle = uTime / period * speed * .8 + drift * 9.;
  uint turn = uint(floor(cycle));
  float fall = fract(cycle) * period;

  float column = random(id, turn + 100u) * uResolution.x * ${RAIN_SPAN.toFixed(3)};

  /* Premier obstacle rencontré : une lettre, une épaule, le curseur ou le sol */
  float ground = mix(uGround.x, uGround.y, near);
  float hit = min(ground, min(impact(column, uShift.x, 0), impact(column, uShift.y, 1)));
  float reach = column - ${RAIN_SLOPE} * uPointer.y - uPointer.x;
  if (abs(reach) < uPointer.z * (1. - uHold)) {
    float dome = uPointer.y - sqrt(uPointer.z * uPointer.z - reach * reach) * .55;
    hit = min(hit, dome / uResolution.y);
  }

  float len = (22. + 46. * depth) / uResolution.y;

  /* Le toit se vide : une goutte sur quatre-vingts file du bout du nom au sol */
  bool isRunoff = uEaves.y > 0. && random(id, 21u) < .0125;
  if (isRunoff) {
    float way = fract(cycle);
    float from = uEaves.y / uResolution.y;
    float stray = random(id, turn + 31u) - .5;
    fall = from + way * way * (1.12 - from);
    column = uEaves.x + uShift.x + stray * (5. + 16. * way) + ${RAIN_SLOPE} * fall * uResolution.y;
    len *= .25 + .6 * way;
    ground = 1.2;
    hit = 1.2;
  }
  vec2 point;
  vCentre = vec2(0.);
  vHold = 0.;
  vLens = 0.;
  vCorner = corner;
  vIsSplash = 0.;
  vAlpha = mix(.10, .42, depth) * mix(1., .42, uCharge);
  if (isRunoff) vAlpha = .5;

  if (fall < hit) {
    float y = min(fall - len * (1. - corner.y), hit);
    point = vec2(column - ${RAIN_SLOPE} * y * uResolution.y + (corner.x - .5) * (.7 + .9 * depth), y * uResolution.y);

    if (uHold > 0.) {
      /* Le trait se ramasse en goutte. Trois plans, comme à la mise au point :
         le fond en éclats, quelques lentilles nettes, de rares taches au bord
         de l'objectif. Une taille unique donnerait des bulles. */
      float lot = random(id, 11u);
      float spread = random(id, 12u);
      vLens = lot > .9988 ? 2. : lot > .958 ? 1. : 0.;
      float size = vLens > 1.5 ? mix(24., 58., spread)
        : vLens > .5 ? mix(1.8, 13., pow(spread, 7.))
        : .45 + .75 * depth;
      float plane = vLens > 1.5 ? 2.1 : vLens > .5 ? .75 + size * .07 : depth;
      vec2 centre = vec2(column - ${RAIN_SLOPE} * fall * uResolution.y, (fall - len * .5) * uResolution.y);
      /* On se déplace dans la pluie : les plans glissent selon leur distance */
      vec2 middle = uResolution * vec2(.5, .42);
      centre += (centre - middle) * uHold * .10 * plane * plane;
      centre -= uLean * uResolution.x * vec2(.034, .020) * plane * plane * uHold;
      /* La main écarte les gouttes, sans dessiner de cercle */
      vec2 away = centre - uPointer.xy;
      float gap = length(away);
      float push = uPointer.z * 3.4;
      if (gap < push && gap > .01) {
        float ease = 1. - gap / push;
        centre += away / gap * push * .42 * ease * ease * uHold;
      }
      /* Sous le toit, tout reste au sec, même le temps arrêté */
      centre.y = min(centre.y, max(hit * uResolution.y - size, 0.));

      /* Une goutte en chute n'est pas ronde : elle s'étire et se déforme */
      float stretch = vLens > 1.5 ? 1. : vLens > .5 ? 1.12 + .5 * random(id, 14u) : 3.4;
      vec2 local = (corner - .5) * 2. * size * vec2(1., stretch);
      local.x -= local.y * ${RAIN_SLOPE};
      point = mix(point, centre + local, uHold);
      vCentre = centre;
      vHold = uHold;
      float sparkle = random(id, 15u);
      float held = vLens > 1.5 ? .085 : vLens > .5 ? .95 : .06 + .62 * pow(sparkle, 5.) + .16 * depth;
      vAlpha = mix(vAlpha, held, uHold);
    }
  } else {
    /* La goutte éclate : elle tombe vite, puis tout s'arrête net */
    float life = clamp((fall - hit) * uResolution.y / 1500. / .16, 0., 1.);
    float angle = (random(id, turn + 5000u) - .5) * 2.4;
    float jump = 60. + 110. * random(id, turn + 9000u);
    float radius = (1. - life) * (1.1 + 1.7 * depth);
    point = vec2(column - ${RAIN_SLOPE} * hit * uResolution.y, hit * uResolution.y);
    point += vec2(angle * 70., -jump) * life * .17 + vec2(0., life * life * 16.);
    point += (corner - .5) * 2. * radius;
    vIsSplash = 1.;
    vAlpha = (hit > .995 || life >= 1.) ? 0. : (1. - life) * .95 * mix(1., .72, uCharge);
    if (hit >= ground) vAlpha *= .4;
    vAlpha *= 1. - uHold * .72;
  }
  vAlpha *= mix(.3, 1., uExposure);
  /* La navigation reste lisible, même sous le déluge */
  vAlpha *= mix(1., .16 + .84 * smoothstep(50., 130., point.y), uCharge);

  vec2 clip = point / uResolution * 2. - 1.;
  gl_Position = vec4(clip.x, -clip.y, 0., 1.);
}`;

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
in vec2 vCorner;
in float vAlpha;
in float vIsSplash;
in vec2 vCentre;
in float vHold;
in float vLens;
uniform sampler2D tPlate;
uniform vec4 uPlate;
uniform float uPan;
uniform float uFlash;
out vec4 fragColor;

/* Une goutte est une lentille : elle montre la ville entière, à l'envers.
   Le centre laisse voir au travers, le bord concentre le noir et la lumière. */
vec4 lens() {
  vec2 n = (vCorner - .5) * 2.;
  float reach = dot(n, n);
  if (reach > 1.) return vec4(0.);
  vec2 uv = (vCentre - uPlate.xy + vec2(uPan, 0.)) / uPlate.zw;
  float bulge = 1. + reach * .9;
  /* Devant le mur sombre, la goutte ne trouve presque plus de lumière à plier */
  float wall = smoothstep(.56, .80, uv.x);
  uv = mix(uv, vec2(.36, .36), .45) - n * bulge * vec2(.13, .20);
  vec3 scene = textureLod(tPlate, clamp(uv, vec2(.01), vec2(.60, .98)), 1.6).rgb * (1. - wall * .62);
  vec3 color = scene * scene * 3.2 + scene * .5;
  color *= 1. - smoothstep(.45, .92, reach) * .8;
  /* À l'envers, le ciel lumineux se retrouve en bas */
  color += vec3(.55, .95, .88) * smoothstep(.50, .86, reach) * smoothstep(1., .9, reach) * smoothstep(.25, .95, n.y) * .9;
  color += vec3(.95, 1., .98) * smoothstep(.022, .004, dot(n - vec2(-.34, -.46), n - vec2(-.34, -.46)));
  color *= 1. + uFlash * .8;
  float body = mix(.62, 1., smoothstep(.2, .8, reach));
  return vec4(color, body) * smoothstep(1., .86, reach);
}

/* Trop près pour être nette : un disque pâle, plus clair au bord */
vec4 blur() {
  float reach = length(vCorner - .5) * 2.;
  vec3 color = mix(vec3(.24, .81, .70), vec3(.91, .66, .22), step(.72, fract(vCentre.x * .013)));
  return vec4(color, .35) * smoothstep(1., .82, reach) * (.6 + .4 * reach * reach);
}

vec4 spark() {
  float reach = length(vCorner - .5) * 2.;
  return vec4(.80, 1., .96, .5) * smoothstep(1., .1, reach);
}

void main() {
  float shape = vIsSplash > .5 ? smoothstep(.5, .2, length(vCorner - .5)) : vCorner.y * vCorner.y;
  vec3 color = vIsSplash > .5 ? vec3(.78, .98, .93) : vec3(.62, .86, .82);
  vec4 streak = vec4(color, 1.) * shape;
  if (vHold > 0.) {
    vec4 held = vLens > 1.5 ? blur() : vLens > .5 ? lens() : spark();
    /* Le trait s'efface avant que la goutte ne grossisse : son dégradé, étiré
       sur toute la surface, dessinerait un carré autour d'elle. */
    streak = streak * (1. - smoothstep(0., .3, vHold)) + held * smoothstep(.15, .8, vHold);
  }
  fragColor = streak * vAlpha;
}`;

export function createRain(gl: OGLRenderingContext, impacts: Texture, plate: Texture) {
  /* Aucun attribut : tout vient de gl_VertexID, deux triangles par goutte */
  const geometry = new Geometry(gl);

  const program = new Program(gl, {
    vertex: VERTEX,
    fragment: FRAGMENT,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    cullFace: false as unknown as GLenum,
    uniforms: {
      tImpacts: { value: impacts },
      uResolution: { value: [1, 1] },
      uShift: { value: [0, 0] },
      uPointer: { value: [0, 0, 0] },
      uEaves: { value: [0, 0] },
      uGround: { value: [0.66, 1.12] },
      uTime: { value: 0 },
      uCharge: { value: 0 },
      uExposure: { value: 1 },
      uHold: { value: 0 },
      uLean: { value: [0, 0] },
      tPlate: { value: plate },
      uPlate: { value: [0, 0, 1, 1] },
      uPan: { value: 0 },
      uFlash: { value: 0 },
    },
  });
  program.setBlendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const mesh = new Mesh(gl, { geometry, program });
  mesh.frustumCulled = false;
  return { mesh, program, setCount: (drops: number) => geometry.setDrawRange(0, drops * 6) };
}
