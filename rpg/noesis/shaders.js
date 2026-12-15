import * as THREE from 'three';

const DEFAULT_PRIMARY = 0x38e8ff;
const DEFAULT_SECONDARY = 0x9b5cff;
const DEFAULT_BG = 0x02030a;

function toColor(value, fallback) {
  if (value instanceof THREE.Color) return value.clone();
  if (value === undefined || value === null) return new THREE.Color(fallback);
  return new THREE.Color(value);
}

function baseUniforms(primary, secondary, bg) {
  return {
    uTime: { value: 0 },
    uPrimary: { value: toColor(primary, DEFAULT_PRIMARY) },
    uSecondary: { value: toColor(secondary, DEFAULT_SECONDARY) },
    uBg: { value: toColor(bg, DEFAULT_BG) }
  };
}

const NOISE_GLSL = /* glsl */ `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
            i.z + vec4(0.0, i1.z, i2.z, 1.0))
          + i.y + vec4(0.0, i1.y, i2.y, 1.0))
          + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 gx = x_ * ns.x + ns.yyyy;
  vec4 gy = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(gx) - abs(gy);
  vec4 b0 = vec4(gx.xy, gy.xy);
  vec4 b1 = vec4(gx.zw, gy.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

float fbm(vec3 p) {
  float f = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    f += a * snoise(p);
    p = p * 2.02 + vec3(1.7, 9.2, 3.1);
    a *= 0.5;
  }
  return f;
}

float fbm3(vec3 p) {
  float f = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    f += a * snoise(p);
    p = p * 2.03 + vec3(5.1, 1.3, 7.7);
    a *= 0.5;
  }
  return f;
}

float hash13(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

vec3 hash33(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}
`;

/* ------------------------------------------------------------------ */
/* 1. Nebula sky                                                       */
/* ------------------------------------------------------------------ */

export function createNebulaSkyMaterial({ primary, secondary, bg, equirect = false } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: baseUniforms(primary, secondary, bg),
    side: equirect ? THREE.FrontSide : THREE.BackSide,
    depthWrite: false,
    depthTest: !equirect,
    fog: false,
    vertexShader: equirect
      ? /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `
      : /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize((modelMatrix * vec4(position, 0.0)).xyz);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uPrimary;
      uniform vec3 uSecondary;
      uniform vec3 uBg;
      ${equirect ? 'varying vec2 vUv;' : 'varying vec3 vDir;'}

      ${NOISE_GLSL}

      float starLayer(vec3 dir, float scale, float density, float seed) {
        vec3 p = dir * scale;
        vec3 id = floor(p);
        vec3 f = fract(p) - 0.5;
        float h = hash13(id + seed);
        if (h < density) return 0.0;
        vec3 off = (hash33(id + seed * 1.7) - 0.5) * 0.6;
        float d = length(f - off);
        float size = mix(0.035, 0.11, hash13(id * 1.31 + seed));
        float core = 1.0 - smoothstep(0.0, size, d);
        core = core * core * core;
        float tw = 0.7 + 0.3 * sin(uTime * (1.3 + h * 4.0) + h * 61.0);
        float strength = (h - density) / (1.0 - density);
        return core * tw * (0.35 + 0.65 * strength);
      }

      void main() {
        ${
          equirect
            ? `
        float phi = (vUv.x - 0.5) * 6.28318530718;
        float theta = (1.0 - vUv.y) * 3.14159265359;
        vec3 dir = normalize(vec3(-cos(phi) * sin(theta), cos(theta), -sin(phi) * sin(theta)));
        `
            : 'vec3 dir = normalize(vDir);'
        }
        float t = uTime * 0.01;

        vec3 p = dir * 2.2;
        float n1 = fbm(p + vec3(t, 0.0, -t));
        float n2 = fbm(p * 1.9 + vec3(n1 * 0.8) - vec3(0.0, t, 0.0));
        float neb = smoothstep(-0.15, 0.85, n1 * 0.6 + n2 * 0.5);
        float nebHot = smoothstep(0.35, 0.95, n2 * 0.5 + 0.5) * neb;

        vec3 gN = normalize(vec3(0.35, 1.0, -0.25));
        float gd = dot(dir, gN);
        float band = exp(-gd * gd * 10.0);
        float laneWarp = fbm3(dir * 3.0 + vec3(2.3));
        float laneArg = gd * 14.0 + laneWarp * 1.5;
        float lane = exp(-laneArg * laneArg);
        float dust = smoothstep(-0.2, 0.5, fbm3(dir * 7.0 + vec3(3.1)));

        vec3 col = uBg;
        col += uSecondary * neb * 0.16 * (0.45 + band);
        col += uPrimary * nebHot * 0.14 * (0.5 + band);
        col += mix(uPrimary, uSecondary, 0.5) * band * 0.06;
        col *= 1.0 - lane * 0.8 * dust;

        float ay = dir.y;
        float curtainNoise = snoise(vec3(dir.xz * 3.0, t * 6.0));
        float curtain = sin(dir.x * 9.0 + dir.z * 4.0 + curtainNoise * 2.5 + uTime * 0.15) * 0.5 + 0.5;
        float aurMask = smoothstep(0.05, 0.35, ay) * (1.0 - smoothstep(0.45, 0.85, ay));
        float shimmer = 0.75 + 0.25 * sin(uTime * 0.9 + dir.x * 40.0);
        float aur = pow(curtain, 6.0) * aurMask * shimmer;
        col += mix(uPrimary, uSecondary, curtain) * aur * 0.1;

        float s = 0.0;
        s += starLayer(dir, 320.0, 0.965, 11.0) * 0.55;
        s += starLayer(dir, 160.0, 0.975, 37.0) * 0.85;
        s += starLayer(dir, 70.0, 0.985, 73.0) * 1.35;
        s *= 1.0 - lane * 0.7 * dust;
        vec3 starTint = mix(vec3(1.0), mix(uPrimary, uSecondary, hash13(floor(dir * 160.0))), 0.25);
        col += starTint * s;

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
}

/* ------------------------------------------------------------------ */
/* 2. Planet surface                                                   */
/* ------------------------------------------------------------------ */

export function createPlanetSurfaceMaterial({ primary, secondary, bg } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: baseUniforms(primary, secondary, bg),
    vertexShader: /* glsl */ `
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      varying vec3 vObjPos;
      void main() {
        vObjPos = normalize(position);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uPrimary;
      uniform vec3 uSecondary;
      uniform vec3 uBg;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      varying vec3 vObjPos;

      ${NOISE_GLSL}

      vec2 voronoiFast(vec3 p) {
        vec3 id = floor(p);
        vec3 f = fract(p);
        float f1 = 8.0;
        float f2 = 8.0;
        for (int k = 0; k <= 1; k++) {
          for (int j = 0; j <= 1; j++) {
            for (int i = 0; i <= 1; i++) {
              vec3 g = vec3(float(i), float(j), float(k)) - step(f, vec3(0.5));
              vec3 o = hash33(id + g);
              vec3 r = g + o - f;
              float d = dot(r, r);
              if (d < f1) {
                f2 = f1;
                f1 = d;
              } else if (d < f2) {
                f2 = d;
              }
            }
          }
        }
        return vec2(sqrt(f1), sqrt(f2));
      }

      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(vec3(0.6, 0.55, 0.5));
        vec3 o = vObjPos;
        float t = uTime;

        float ndl = dot(N, L);
        float diffuse = max(ndl, 0.0);
        float dayMask = smoothstep(-0.12, 0.25, ndl);
        float nightMask = 1.0 - smoothstep(-0.2, 0.12, ndl);
        float twilight = smoothstep(-0.3, 0.0, ndl) * (1.0 - smoothstep(0.0, 0.3, ndl));

        float cont = fbm3(o * 2.4 + vec3(4.2));
        float land = smoothstep(0.0, 0.07, cont);
        float relief = fbm3(o * 9.0) * 0.5 + 0.5;

        vec3 ocean = vec3(0.008, 0.025, 0.06) + uSecondary * 0.04;
        vec3 obsidian = vec3(0.045, 0.045, 0.055) + uPrimary * 0.02 * relief;
        vec3 surface = mix(ocean, obsidian * (0.6 + 0.6 * relief), land);

        float cWarp = snoise(o * 2.2 + vec3(t * 0.004)) * 0.45;
        float clouds = smoothstep(0.08, 0.58, fbm3(o * 4.0 + vec3(t * 0.01, 0.0, 0.0) + cWarp));
        surface = mix(surface, vec3(0.75, 0.8, 0.88), clouds * 0.55);

        vec3 dayCol = surface * (0.05 + 1.1 * diffuse);

        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N, H), 0.0), 90.0) * (1.0 - land) * (1.0 - clouds);
        dayCol += vec3(1.0, 0.92, 0.78) * spec * 0.9 * dayMask;

        float nightWeight = nightMask + twilight * 0.5;
        vec3 nightCol = surface * 0.015;
        if (nightWeight > 0.01) {
          vec2 vor = voronoiFast(o * 22.0);
          float edgeD = vor.y - vor.x;
          float roads = 1.0 - smoothstep(0.0, 0.06, edgeD);
          float nodes = 1.0 - smoothstep(0.0, 0.09, vor.x);
          float streets = 1.0 - smoothstep(0.0, 0.05, abs(snoise(o * 64.0)));
          float cluster = smoothstep(-0.1, 0.4, fbm3(o * 5.0 + vec3(1.3)));
          float cityMask = land * cluster * (1.0 - clouds * 0.7);
          float flicker = 0.85 + 0.15 * sin(t * 2.0 + hash13(floor(o * 22.0)) * 40.0);
          float city = (roads * 0.7 + nodes * 1.0 + streets * 0.3) * cityMask * flicker;

          vec3 gold = vec3(1.0, 0.7, 0.28);
          vec3 cityCol = mix(gold, uPrimary, roads * 0.6) * city;

          float veinN = abs(snoise(o * 5.0 + vec3(0.0, t * 0.03, 0.0)));
          float vein = 1.0 - smoothstep(0.0, 0.035, veinN);
          float veinPulse = 0.6 + 0.4 * sin(t * 1.5 - dot(o, vec3(9.0, 4.0, 6.0)));
          vec3 veinCol = mix(uPrimary, uSecondary, 0.35) * vein * veinPulse * (0.4 + 0.6 * land);

          nightCol += (cityCol * 1.15 + veinCol * 0.9) * nightWeight;
        }

        vec3 col = dayCol * dayMask + nightCol;

        float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
        vec3 warm = vec3(1.0, 0.55, 0.3);
        vec3 scatter = mix(uSecondary * 0.8 + vec3(0.15, 0.3, 0.6), warm, twilight);
        col += scatter * fres * smoothstep(-0.25, 0.5, ndl) * 0.8;
        col += warm * twilight * 0.05;

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
}

/* ------------------------------------------------------------------ */
/* 3. Atmosphere glow                                                  */
/* ------------------------------------------------------------------ */

export function createAtmosphereGlowMaterial({ primary, secondary, bg } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: baseUniforms(primary, secondary, bg),
    side: THREE.BackSide,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      void main() {
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uPrimary;
      uniform vec3 uSecondary;
      uniform vec3 uBg;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;

      void main() {
        vec3 N = normalize(vNormalW);
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(vec3(0.6, 0.55, 0.5));

        float facing = dot(-viewDir, N);
        float halo = pow(1.0 - max(0.0, facing), 4.0);
        float outerFade = smoothstep(0.0, 0.14, facing);
        float intensity = halo * outerFade;

        float sunSide = smoothstep(-0.35, 0.6, dot(N, L));
        intensity *= mix(0.22, 1.0, sunSide);
        intensity *= 0.96 + 0.04 * sin(uTime * 0.7);

        vec3 rayleigh = mix(uSecondary, uPrimary, halo);
        vec3 warm = vec3(1.0, 0.6, 0.35);
        float terminator = sunSide * (1.0 - sunSide) * 4.0;
        vec3 col = mix(rayleigh, warm, terminator * 0.35) * intensity * 1.1;

        gl_FragColor = vec4(col, clamp(intensity, 0.0, 1.0));
      }
    `
  });
}

/* ------------------------------------------------------------------ */
/* 4. Holo deck                                                        */
/* ------------------------------------------------------------------ */

export function createHoloDeckMaterial({ primary, secondary, bg } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: baseUniforms(primary, secondary, bg),
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    extensions: { derivatives: true },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uPrimary;
      uniform vec3 uSecondary;
      uniform vec3 uBg;
      varying vec2 vUv;

      #define TAU 6.28318530718

      float hash12(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }

      float hexDist(vec2 p) {
        p = abs(p);
        return max(dot(p, normalize(vec2(1.0, 1.7320508))), p.x);
      }

      vec3 hexCoords(vec2 uv) {
        vec2 r = vec2(1.0, 1.7320508);
        vec2 h = r * 0.5;
        vec2 a = mod(uv, r) - h;
        vec2 b = mod(uv - h, r) - h;
        vec2 gv = dot(a, a) < dot(b, b) ? a : b;
        float edge = 0.5 - hexDist(gv);
        vec2 id = uv - gv;
        return vec3(edge, id);
      }

      float aaLine(float d, float width) {
        float fw = fwidth(d);
        return 1.0 - smoothstep(width, width + fw * 1.5, d);
      }

      void main() {
        vec2 p = vUv - 0.5;
        float r = length(p);
        float a = atan(p.y, p.x);
        float t = uTime;

        vec3 hc = hexCoords(p * 30.0);
        float hexEdge = aaLine(hc.x, 0.02);
        float cellRand = hash12(hc.yz);
        float cellFlicker = step(0.93, cellRand) * (0.5 + 0.5 * sin(t * 3.0 + cellRand * 50.0));
        float hexFill = cellFlicker * (1.0 - smoothstep(0.0, 0.5, 0.5 - hc.x)) * 0.25;
        float hex = hexEdge * 0.22 + hexFill;

        float rr = r * 24.0;
        float ringD = abs(fract(rr + 0.5) - 0.5) / 24.0;
        float rings = aaLine(ringD, 0.0004) * 0.35;
        float rrMajor = r * 24.0 / 4.0;
        float majorD = abs(fract(rrMajor + 0.5) - 0.5) * 4.0 / 24.0;
        rings += aaLine(majorD, 0.0012) * 0.55;

        float tickSeg = a / TAU * 120.0;
        float tickD = abs(fract(tickSeg + 0.5) - 0.5) * (TAU / 120.0) * r;
        float tickBand = smoothstep(0.405, 0.41, r) * (1.0 - smoothstep(0.43, 0.435, r));
        rings += aaLine(tickD, 0.0006) * tickBand * 0.6;

        float seg = a / TAU * 12.0;
        float segId = floor(seg + 0.5);
        float condD = abs(fract(seg + 0.5) - 0.5) * (TAU / 12.0) * r;
        float conduitMask = smoothstep(0.04, 0.07, r);
        float conduit = aaLine(condD, 0.0018) * conduitMask;
        float pulse = pow(fract(r * 5.0 - t * 0.8 + segId * 0.37), 10.0);
        float conduits = conduit * (0.3 + 1.1 * pulse);
        float conduitGlow = exp(-condD * 260.0) * conduitMask * pulse * 0.35;

        float sweepAngle = mod(t * 0.6, TAU);
        float diff = mod(sweepAngle - a, TAU);
        float sweep = exp(-diff * 2.5) * 0.35;
        float sweepEdge = (1.0 - smoothstep(0.0, 0.025, diff)) * 0.5;
        float sweepMask = smoothstep(0.03, 0.06, r) * (1.0 - smoothstep(0.44, 0.47, r));
        float scanner = (sweep + sweepEdge) * sweepMask;

        float hubD = abs(r - 0.035);
        float hub = aaLine(hubD, 0.0015) * 0.8;
        hub += (1.0 - smoothstep(0.0, 0.03, r)) * (0.35 + 0.15 * sin(t * 2.0));

        float rimD = abs(r - 0.47);
        float rim = aaLine(rimD, 0.0015) * 0.7;

        vec3 col = vec3(0.0);
        col += uPrimary * (hex * (0.7 + scanner) + rings + conduits + conduitGlow + rim);
        col += uSecondary * (scanner * 0.9 + hub);
        col += mix(uPrimary, uSecondary, 0.5) * hexFill;

        col = min(col, vec3(0.85));

        float intensity = max(max(col.r, col.g), col.b);
        float falloff = 1.0 - smoothstep(0.43, 0.49, r);
        float alpha = clamp(intensity * 1.2 + 0.04, 0.0, 1.0) * falloff;

        if (alpha < 0.003) discard;
        gl_FragColor = vec4(col * falloff, alpha);
      }
    `
  });
}

/* ------------------------------------------------------------------ */
/* 5. Singularity core                                                 */
/* ------------------------------------------------------------------ */

export function createSingularityCoreMaterial({ primary, secondary, bg } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: baseUniforms(primary, secondary, bg),
    vertexShader: /* glsl */ `
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      varying vec3 vObjPos;
      void main() {
        vObjPos = position;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uPrimary;
      uniform vec3 uSecondary;
      uniform vec3 uBg;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      varying vec3 vObjPos;

      ${NOISE_GLSL}

      mat2 rot2(float ang) {
        float c = cos(ang);
        float s = sin(ang);
        return mat2(c, -s, s, c);
      }

      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float t = uTime;

        vec3 p = normalize(vObjPos) * 2.0;
        float swirl = t * 0.35 + (1.0 - abs(p.y) * 0.5) * 1.6;
        p.xz = rot2(swirl) * p.xz;

        float warp = fbm3(p * 1.5 - vec3(0.0, t * 0.2, 0.0));
        float n = fbm(p + vec3(0.0, t * 0.3, 0.0) + vec3(warp * 0.8));

        float filN = abs(snoise(p * 3.0 + vec3(n * 1.5) + vec3(t * 0.4, 0.0, -t * 0.25)));
        float filaments = 1.0 - smoothstep(0.0, 0.07, filN);
        float filN2 = abs(snoise(p * 6.5 - vec3(n) + vec3(0.0, t * 0.6, 0.0)));
        float fineFil = 1.0 - smoothstep(0.0, 0.05, filN2);

        float ndv = max(dot(N, V), 0.0);
        float fres = pow(1.0 - ndv, 2.5);
        float coreFacing = pow(ndv, 3.0);

        vec3 plasma = mix(uSecondary * 0.45, uPrimary * 1.25, smoothstep(-0.3, 0.7, n));
        vec3 col = plasma;
        col += vec3(1.0, 0.95, 0.88) * filaments * 1.3;
        col += mix(uPrimary, vec3(1.0), 0.5) * fineFil * 0.6;
        col += mix(uPrimary, vec3(1.0), 0.6) * coreFacing * 0.6;
        col += mix(uPrimary, uSecondary, 0.3) * fres * 2.2;

        float beat = 0.92 + 0.08 * sin(t * 2.4) + 0.04 * sin(t * 5.3);
        col *= beat;

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
}

/* ------------------------------------------------------------------ */
/* Palette helper                                                      */
/* ------------------------------------------------------------------ */

const _tmpColor = new THREE.Color();

/**
 * Updates uPrimary / uSecondary / uBg on a material when those uniforms exist.
 * Call every frame with a small `lerp` (e.g. 0.05) for a smooth transition,
 * or omit it (defaults to 1) to apply the palette instantly.
 */
export function updateShaderPalette(material, { primary, secondary, bg } = {}, lerp = 1) {
  if (!material || !material.uniforms) return;
  const u = material.uniforms;
  const k = THREE.MathUtils.clamp(lerp, 0, 1);

  const apply = (uniform, value) => {
    if (!uniform || value === undefined || value === null) return;
    if (!(uniform.value instanceof THREE.Color)) uniform.value = new THREE.Color();
    if (value instanceof THREE.Color) {
      _tmpColor.copy(value);
    } else {
      _tmpColor.set(value);
    }
    if (k >= 1) {
      uniform.value.copy(_tmpColor);
    } else {
      uniform.value.lerp(_tmpColor, k);
    }
  };

  apply(u.uPrimary, primary);
  apply(u.uSecondary, secondary);
  apply(u.uBg, bg);
}
