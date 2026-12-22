import { Geometry, Mesh, Program, type OGLRenderingContext, type Texture } from "ogl";

/* ============================================================
   Le nom : un miroir découpé en lettres. Ses faces renvoient la ville,
   l'eau qui ruisselle la déforme, et une arête fine prend la lumière.
   Trois lumières le parcourent : le curseur, des phares, et l'éclair.
   ============================================================ */

const VERTEX = /* glsl */ `#version 300 es
in vec2 corner;
uniform vec2 uResolution;
uniform vec4 uBox;
uniform float uShift;
out vec2 vUv;
out vec2 vPixel;
void main() {
  vUv = corner;
  vPixel = uBox.xy + corner * uBox.zw + vec2(uShift, 0.);
  vec2 clip = vPixel / uResolution * 2. - 1.;
  gl_Position = vec4(clip.x, -clip.y, 0., 1.);
}`;

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vPixel;
out vec4 fragColor;

uniform sampler2D tName;     /* couverture, distance au bord */
uniform sampler2D tPlate;
uniform vec2 uResolution;
uniform vec4 uBox;
uniform vec2 uTexel;
uniform float uFontSize;
uniform float uTime;
uniform float uExposure;
uniform float uRain;
uniform float uCharge;
uniform float uFlash;
uniform vec3 uLight;         /* curseur : position en pixels, présence */
uniform vec2 uLean;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x),
             mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
}

/* Eau sur la face. Renvoie la déviation du reflet (xy) et la goutte (z) */
vec3 water(vec2 p, float unit) {
  /* Une goutte sur quelques colonnes : elle accroche, glisse, accroche encore */
  vec2 lane = vec2(p.x / (unit * .062), p.y / unit);
  float column = floor(lane.x);
  float pace = hash(vec2(column, 4.));
  if (pace > .30 + uCharge * .35) return vec3(0.);
  float travel = uTime * (.09 + .3 * pace) + pace * 57.;
  float turn = floor(travel);
  float t = fract(travel) * 4.;
  float y = (floor(t) + smoothstep(.35, 1., fract(t))) / 4. * 1.3 - .15;
  float wander = (hash(vec2(column, turn)) - .5) * .5 + sin(lane.y * 17. + pace * 90.) * .05;
  vec2 at = vec2(fract(lane.x) - .5 - wander, (lane.y - y) * 16.);
  float drop = smoothstep(.21, .13, length(at * vec2(1., .62)));
  float trail = smoothstep(.09, .0, abs(at.x)) * step(at.y, 0.) * smoothstep(-7., 0., at.y);
  return vec3(at * drop * 3.4 + vec2(at.x * 5. * trail, 0.), drop);
}

/* La ville dans le miroir : inversée de gauche à droite, étendue à tout le nom */
vec3 city(vec2 bend, float blur) {
  float across = clamp(vPixel.x / uResolution.x, 0., 1.);
  float down = (vUv.y - .5);
  vec2 at = vec2(.590 - .275 * across, .375 + down * .27) + bend;
  return textureLod(tPlate, clamp(at, vec2(.02), vec2(.595, .97)), blur).rgb;
}

void main() {
  vec4 field = texture(tName, vUv);
  if (field.r < .004) discard;

  vec2 e = uTexel * 1.5;
  vec2 slope = vec2(
    texture(tName, vUv + vec2(e.x, 0.)).g - texture(tName, vUv - vec2(e.x, 0.)).g,
    texture(tName, vUv + vec2(0., e.y)).g - texture(tName, vUv - vec2(0., e.y)).g);
  vec2 outward = -slope / max(length(slope), .0001);
  float edge = (1. - smoothstep(.55, 1., field.g)) * smoothstep(0., .03, length(slope));

  vec2 p = vPixel - uBox.xy;
  float inLine = clamp(vUv.y, 0., 1.);

  /* Film d'eau : le reflet ondule lentement, vers le bas */
  vec2 q = p / uFontSize;
  float film = noise(vec2(q.x * 7., q.y * 2.6 - uTime * .22)) - .5;
  float fine = noise(vec2(q.x * 26., q.y * 5. - uTime * .5)) - .5;
  vec3 wet = water(p, uFontSize) * uRain;
  vec2 bend = vec2(film * .007 + fine * .003, film * .010) * (.35 + uRain * (.65 + uCharge));
  bend += uLean * vec2(-.030, -.022);
  bend -= wet.xy * vec2(.09, .12);

  vec3 mirror = city(bend, wet.z);
  vec3 ambient = city(bend, 5.);

  /* Argent sombre éclairé par la ville. Le plancher garde le nom lisible
     d'un coup d'œil, y compris là où le reflet tombe sur un mur noir. */
  vec3 silver = mix(vec3(.66, .70, .705), vec3(.27, .315, .335), smoothstep(.0, .92, inLine));
  float detail = dot(mirror - ambient, vec3(.33));
  vec3 color = silver + (min(mirror, .62) * .42 + max(detail, 0.) * mirror * 2.8) * uExposure;
  color *= 1. + clamp(detail * 2.6, -.38, .30) * uExposure;

  /* Lame de lumière : le ciel se coupe net sur la face, comme sur du chrome */
  float blade = q.y + q.x * .16 + film * .10 - uLean.x * .35 - uLean.y * .20;
  float cut = smoothstep(.0, .012, sin(blade * 2.3 + .7)) ;
  color *= mix(.93, 1.05, cut);

  /* Arête : le haut capte le ciel, le bas tombe dans l'ombre, et le côté
     gauche garde un peu du rouge et de l'ambre des feux */
  float top = max(-outward.y, 0.);
  float bottom = max(outward.y, 0.);
  float left = max(-outward.x, 0.);
  vec3 rim = vec3(.86, 1., .97) * (top * 1.05 + left * .45) + vec3(1., .62, .30) * max(outward.x, 0.) * .16;
  color = mix(color, color * (1. - bottom * .72) + rim * (.45 + .55 * uExposure), edge);

  /* Le curseur porte une lampe : l'arête s'allume, la face s'éclaire */
  vec2 toLight = uLight.xy - vPixel;
  float reach = exp(-dot(toLight, toLight) / (uFontSize * uFontSize * .75)) * uLight.z;
  float facing = max(dot(outward, normalize(toLight + .001)), 0.);
  color += vec3(.80, 1., .96) * reach * (.16 + edge * facing * 1.1);
  color += mirror * reach * .5;

  /* Des phares passent au loin : l'état de repos reste vivant */
  float beam = fract(uTime * .065) * 1.9 - .45;
  float sweep = exp(-pow((vUv.x - beam + vUv.y * .06) * 13., 2.));
  color += vec3(1., .78, .48) * sweep * (.10 + edge * .75) * uExposure;

  /* Goutte : une petite lentille, sombre au bord, avec un éclat */
  color *= 1. - wet.z * .18;
  color += vec3(.85, 1., .97) * wet.z * smoothstep(.30, .0, length(wet.xy - vec2(-.20, -.30))) * .55;

  color += uFlash * (vec3(.26, .40, .38) * (1. - inLine * .55) + rim * edge * .5 + mirror * .6);
  color = min(color, vec3(1.));

  float alpha = smoothstep(.08, .92, field.r);
  fragColor = vec4(color * alpha, alpha);
}`;

export function createName(gl: OGLRenderingContext, name: Texture, plate: Texture) {
  const geometry = new Geometry(gl, {
    corner: { size: 2, data: new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]) },
  });
  const program = new Program(gl, {
    vertex: VERTEX,
    fragment: FRAGMENT,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    cullFace: false as unknown as GLenum,
    uniforms: {
      tName: { value: name },
      tPlate: { value: plate },
      uResolution: { value: [1, 1] },
      uBox: { value: [0, 0, 1, 1] },
      uTexel: { value: [1, 1] },
      uFontSize: { value: 100 },
      uShift: { value: 0 },
      uTime: { value: 0 },
      uExposure: { value: 1 },
      uRain: { value: 0 },
      uCharge: { value: 0 },
      uFlash: { value: 0 },
      uLight: { value: [0, 0, 0] },
      uLean: { value: [0, 0] },
    },
  });
  program.setBlendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const mesh = new Mesh(gl, { geometry, program, mode: gl.TRIANGLE_STRIP });
  mesh.frustumCulled = false;
  return { mesh, program };
}
