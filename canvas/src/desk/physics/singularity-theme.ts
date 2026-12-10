import * as THREE from "three";

/** Three locked looks for the 3D arena (`?theme=a|b|c`). `a` is the default (Living Night brass). */
export type ThemeId = "a" | "b" | "c";

export interface Theme {
  id: ThemeId;
  name: string;
  surfLo: number;
  surfMid: number;
  surfHi: number;
  iso: number;
  isoAlpha: number;
  surfAlpha: number;
  cube: number;
  cubeAlpha: number;
  grid: number;
  crown: number;
  crownGlow: number;
  glow: number; // crown halo strength
  haze: number; // volumetric shell strength
  rings: number; // floor gravity ring alpha
  streams: number; // particles per stream
  quality: number;
  cheap: number;
  ref: number;
  comp: number;
  stageBg: string;
}

export const THEMES: Record<ThemeId, Theme> = {
  a: {
    id: "a", name: "Warm Observatory Brass",
    surfLo: 0x24403c, surfMid: 0x6fb8ad, surfHi: 0xd7b986, iso: 0xe6cd96, isoAlpha: 0.78, surfAlpha: 0.36,
    cube: 0x4a463a, cubeAlpha: 1.0, grid: 0x34312a,
    crown: 0xd7b986, crownGlow: 0xf0d9a4, glow: 1.0, haze: 0.55, rings: 0.4, streams: 28,
    quality: 0x6ea8ff, cheap: 0x6fb8ad, ref: 0x9be36b, comp: 0xd8786b,
    stageBg: "radial-gradient(90% 80% at 62% 30%, rgba(215,185,134,.13), rgba(12,12,10,0) 60%), #0c0c0a",
  },
  b: {
    id: "b", name: "Crisp Architectural Glass",
    surfLo: 0x1b2836, surfMid: 0x8fb4d6, surfHi: 0xc9dcec, iso: 0xd6e4f1, isoAlpha: 0.95, surfAlpha: 0.46,
    cube: 0xa9bccd, cubeAlpha: 0.55, grid: 0x3b4a5a,
    crown: 0xdbe7f2, crownGlow: 0xcfe3f6, glow: 0.38, haze: 0.12, rings: 0.18, streams: 16,
    quality: 0x7fb0ff, cheap: 0x7fd6c6, ref: 0xb7e07a, comp: 0xe08a7e,
    stageBg: "linear-gradient(180deg, #121a22 0%, #0b1016 100%)",
  },
  c: {
    id: "c", name: "Deep Volumetric Gravitational Field",
    surfLo: 0x150d38, surfMid: 0x5b3fd1, surfHi: 0xf3b6ff, iso: 0xc7a8ff, isoAlpha: 0.7, surfAlpha: 0.3,
    cube: 0x3a2f6a, cubeAlpha: 0.6, grid: 0x271d52,
    crown: 0xd9b67c, crownGlow: 0xe6a35c, glow: 0.8, haze: 0.5, rings: 0.9, streams: 40,
    quality: 0x8aa4ff, cheap: 0x62e0d0, ref: 0xb5f08a, comp: 0xff8a7a,
    stageBg: "radial-gradient(70% 70% at 55% 42%, rgba(120,70,255,.28), rgba(10,6,28,0) 70%), #07051a",
  },
};

export function themeFromSearch(search: string): Theme {
  const raw = new URLSearchParams(search).get("theme")?.toLowerCase();
  return THEMES[(raw === "b" || raw === "c" ? raw : "a") as ThemeId];
}

/** Shared uniforms for the depth cue (fades far geometry so the 3D reads as depth, not a flat wireframe). */
export interface DepthUniforms {
  uNear: { value: number };
  uFar: { value: number };
  uTime: { value: number };
}

export const makeDepthUniforms = (): DepthUniforms => ({ uNear: { value: 2 }, uFar: { value: 6 }, uTime: { value: 0 } });

const DEPTH_VERT = /* glsl */ `
attribute vec3 aCol;
varying vec3 vC; varying float vD;
void main(){ vC = aCol; vec4 mv = modelViewMatrix * vec4(position,1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`;
const DEPTH_FRAG = /* glsl */ `
uniform float uNear; uniform float uFar; uniform float uAlpha;
varying vec3 vC; varying float vD;
void main(){ float t = clamp((vD-uNear)/(uFar-uNear),0.0,1.0); gl_FragColor = vec4(vC, uAlpha*mix(1.0,0.34,t)); }`;

export function depthMaterial(u: DepthUniforms, alpha: number, additive = false): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uNear: u.uNear, uFar: u.uFar, uAlpha: { value: alpha } },
    vertexShader: DEPTH_VERT, fragmentShader: DEPTH_FRAG,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
}

/** Line segments with a per-vertex colour and the depth cue. */
export function depthLines(points: number[], color: THREE.Color, u: DepthUniforms, alpha: number): THREE.LineSegments {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  const cols: number[] = [];
  for (let i = 0; i < points.length / 3; i++) cols.push(color.r, color.g, color.b);
  g.setAttribute("aCol", new THREE.Float32BufferAttribute(cols, 3));
  return new THREE.LineSegments(g, depthMaterial(u, alpha));
}

/** Marching squares: contour polylines of f on an n×n grid at one level, as flat segment coordinates [x,y,z,…]. */
export function isoSegments(
  f: (u: number, v: number) => number,
  n: number,
  level: number,
  place: (u: number, v: number) => [number, number],
  y: number,
): number[] {
  const out: number[] = [];
  const val: number[][] = [];
  for (let i = 0; i <= n; i++) {
    val[i] = [];
    for (let j = 0; j <= n; j++) val[i]![j] = f(i / n, j / n);
  }
  const cross = (a: number, b: number): number => (level - a) / (b - a);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const v00 = val[i]![j]!, v10 = val[i + 1]![j]!, v11 = val[i + 1]![j + 1]!, v01 = val[i]![j + 1]!;
      const pts: [number, number][] = [];
      const edge = (a: number, b: number, p: () => [number, number]) => { if ((a < level) !== (b < level)) pts.push(p()); };
      edge(v00, v10, () => [(i + cross(v00, v10)) / n, j / n]);
      edge(v10, v11, () => [(i + 1) / n, (j + cross(v10, v11)) / n]);
      edge(v01, v11, () => [(i + cross(v01, v11)) / n, (j + 1) / n]);
      edge(v00, v01, () => [i / n, (j + cross(v00, v01)) / n]);
      if (pts.length === 2 || pts.length === 4) {
        for (let k = 0; k + 1 < pts.length; k += 2) {
          const [ax, az] = place(pts[k]![0], pts[k]![1]);
          const [bx, bz] = place(pts[k + 1]![0], pts[k + 1]![1]);
          out.push(ax, y, az, bx, y, bz);
        }
      }
    }
  }
  return out;
}

const GLOW_VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const GLOW_FRAG = /* glsl */ `
uniform vec3 uColor; uniform vec3 uColor2; uniform float uStrength; uniform float uTime; uniform float uRays;
varying vec2 vUv;
void main(){
  vec2 p = vUv - 0.5; float d = length(p) * 2.0;
  float core = exp(-d*d*9.0);
  float halo = exp(-d*d*2.6) * 0.55;
  float ang = atan(p.y, p.x);
  float rays = pow(abs(cos(ang*2.0 + uTime*0.25)), 26.0) * exp(-d*3.2) * uRays;
  float ring = exp(-pow((d-0.62)*9.0, 2.0)) * 0.35 * (0.75+0.25*sin(uTime*1.6));
  vec3 c = uColor*core + uColor2*(halo+ring) + uColor*rays;
  float a = (core + halo + ring + rays) * uStrength * (1.0 - smoothstep(0.82, 1.0, d));
  gl_FragColor = vec4(min(c * uStrength, vec3(0.62)), min(a, 0.8));
}`;

/** Camera-facing additive glow: soft core, wide halo, a breathing ring and faint cross rays. */
export function makeGlow(color: number, color2: number, size: number, strength: number, rays: number): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) }, uColor2: { value: new THREE.Color(color2) },
      uStrength: { value: strength }, uTime: { value: 0 }, uRays: { value: rays },
    },
    vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG,
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  m.renderOrder = 10;
  return m;
}

/** Fresnel shell: the volumetric rim around the crown (additive, back faces). */
export function makeFresnelShell(color: number, radius: number, strength: number): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uStrength: { value: strength } },
    vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: /* glsl */ `uniform vec3 uColor; uniform float uStrength; varying vec3 vN; varying vec3 vV;
      void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.4); gl_FragColor = vec4(uColor*f*uStrength, f*uStrength); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 24), mat);
}

export const POINTS_VERT = /* glsl */ `
attribute vec3 aCol; attribute float aPhase; uniform float uSize; uniform float uScale;
varying vec3 vC; varying float vA;
void main(){ vC = aCol; vA = smoothstep(0.0,0.12,aPhase) * (1.0 - smoothstep(0.86,1.0,aPhase));
  vec4 mv = modelViewMatrix*vec4(position,1.0); gl_PointSize = uSize * uScale / max(0.2,-mv.z) * (0.6 + 0.8*aPhase); gl_Position = projectionMatrix*mv; }`;
export const POINTS_FRAG = /* glsl */ `
varying vec3 vC; varying float vA;
void main(){ vec2 p = gl_PointCoord-0.5; float d = length(p)*2.0; float a = 1.0 - smoothstep(0.0,1.0,d); a *= a; gl_FragColor = vec4(vC*(0.6+0.8*a), a*vA); }`;
