/* Rhythm Field · the floor in 3D
   ─────────────────────────────────────────────────────────────────────────────────────────────
   Draws what dance-model.js computes; computes nothing about the dance itself. Two figures sculpted from
   smooth swept surfaces (limbs, torso, feet that bend at the ball of the foot), their muscles lit by the
   moment each must produce, the pressure of bare feet on the floor, where the feet go next, the floor's
   lattice and the couple's rosette. three.js (MIT), vendored as one minified module.
   Coordinates are the model's: metres, x to the right, y up the screen (forward), z up. */
import * as THREE from './vendor/three/three.bundle.min.js';

const DM = window.DanceModel;
THREE.Object3D.DEFAULT_UP.set(0, 0, 1);
const TAU = Math.PI * 2;
const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, u) => a + (b - a) * u;

/* ── colour ─────────────────────────────────────────────────────────────────────────────────── */
const PAL = {
  me: { skin: 0xe6c39c, hair: 0x2d2119, line: 'rgb(235,205,160)', heat: [[0, [40, 18, 8]], [0.3, [150, 60, 20]], [0.6, [235, 150, 40]], [0.85, [255, 220, 120]], [1, [255, 250, 225]]] },
  partner: { skin: 0x9dbbe0, hair: 0x1f2430, line: 'rgb(140,190,240)', heat: [[0, [8, 16, 40]], [0.3, [30, 70, 170]], [0.6, [50, 160, 220]], [0.85, [150, 225, 245]], [1, [225, 250, 255]]] }
};
function heat(stops, x) {
  x = clamp(x, 0, 1); let i = 0; while (i < stops.length - 2 && x > stops[i + 1][0]) i++;
  const a = stops[i], b = stops[i + 1], u = (x - a[0]) / (b[0] - a[0]);
  return new THREE.Color((a[1][0] + (b[1][0] - a[1][0]) * u) / 255, (a[1][1] + (b[1][1] - a[1][1]) * u) / 255, (a[1][2] + (b[1][2] - a[1][2]) * u) / 255);
}

/* ── a swept surface: rings of an ellipse along a curve, rebuilt every frame ───────────────────── */
class Sweep {
  constructor(rings, sides, material, caps) {
    this.r = rings; this.s = sides; this.caps = caps || 0;
    const nv = rings * sides + (this.caps ? 2 : 0);
    this.pos = new Float32Array(nv * 3); this.nor = new Float32Array(nv * 3);
    const idx = [];
    for (let i = 0; i < rings - 1; i++) for (let j = 0; j < sides; j++) {
      const a = i * sides + j, b = i * sides + (j + 1) % sides, c = (i + 1) * sides + (j + 1) % sides, d = (i + 1) * sides + j;
      idx.push(a, d, b, b, d, c);
    }
    if (this.caps) {
      const c0 = rings * sides, c1 = c0 + 1, last = (rings - 1) * sides;
      for (let j = 0; j < sides; j++) { idx.push(c0, j, (j + 1) % sides); idx.push(c1, last + (j + 1) % sides, last + j); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(idx);
    this.geo = g; this.mesh = new THREE.Mesh(g, material); this.mesh.castShadow = true; this.mesh.frustumCulled = false;
  }
  /* C: centres; X, Y: unit axes of each ring; A, B: semi-axes along X and Y (Bb: behind, if it differs; sq: how
     square the ring is, 2 an ellipse, more a rounded box) */
  set(C, X, Y, A, B, Bb, sq) {
    const S = this.s, P = this.pos, N = this.nor, e = sq ? 2 / sq : 1;
    for (let i = 0; i < this.r; i++) {
      const c = C[i], x = X[i], y = Y[i], a = A[i];
      for (let j = 0; j < S; j++) {
        const ph = (j / S) * TAU, co0 = Math.cos(ph), si0 = Math.sin(ph), b = si0 < 0 && Bb ? Bb[i] : B[i], k = (i * S + j) * 3;
        const co = Math.sign(co0) * Math.pow(Math.abs(co0), e), si = Math.sign(si0) * Math.pow(Math.abs(si0), e);
        P[k] = c[0] + x[0] * a * co + y[0] * b * si; P[k + 1] = c[1] + x[1] * a * co + y[1] * b * si; P[k + 2] = c[2] + x[2] * a * co + y[2] * b * si;
        // the normal of the (super)ellipse at this point
        const gx = Math.sign(co0) * Math.pow(Math.abs(co0), 2 - e) / a, gy = Math.sign(si0) * Math.pow(Math.abs(si0), 2 - e) / b;
        let nx = x[0] * gx + y[0] * gy, ny = x[1] * gx + y[1] * gy, nz = x[2] * gx + y[2] * gy; const nl = Math.hypot(nx, ny, nz) || 1;
        N[k] = nx / nl; N[k + 1] = ny / nl; N[k + 2] = nz / nl;
      }
    }
    if (this.caps) {
      const k0 = this.r * S * 3, k1 = k0 + 3, c0 = C[0], c1 = C[this.r - 1];
      const t0 = norm(sub(C[0], C[1])), t1 = norm(sub(C[this.r - 1], C[this.r - 2]));
      const e0 = this.caps * Math.min(A[0], B[0]), e1 = this.caps * Math.min(A[this.r - 1], B[this.r - 1]);
      P[k0] = c0[0] + t0[0] * e0; P[k0 + 1] = c0[1] + t0[1] * e0; P[k0 + 2] = c0[2] + t0[2] * e0; N[k0] = t0[0]; N[k0 + 1] = t0[1]; N[k0 + 2] = t0[2];
      P[k1] = c1[0] + t1[0] * e1; P[k1 + 1] = c1[1] + t1[1] * e1; P[k1 + 2] = c1[2] + t1[2] * e1; N[k1] = t1[0]; N[k1 + 1] = t1[1]; N[k1 + 2] = t1[2];
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.normal.needsUpdate = true;
  }
}
function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function sc(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function len(a) { return Math.hypot(a[0], a[1], a[2]); }
function norm(a) { const l = len(a) || 1e-9; return [a[0] / l, a[1] / l, a[2] / l]; }
function mix(a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }

/* a smooth curve through joints, the corners rounded, sampled evenly along its length */
function chain(pts, round, n) {
  const P = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const A = pts[i - 1], B = pts[i], C = pts[i + 1], ab = sub(B, A), bc = sub(C, B), la = len(ab), lc = len(bc);
    const ra = Math.min(round, 0.4 * la), rc = Math.min(round, 0.4 * lc), B1 = sub(B, sc(ab, ra / la)), B2 = add(B, sc(bc, rc / lc));
    P.push(B1); for (let k = 1; k < 8; k++) { const u = k / 8; P.push(add(add(sc(B1, (1 - u) * (1 - u)), sc(B, 2 * u * (1 - u))), sc(B2, u * u))); } P.push(B2);
  }
  P.push(pts[pts.length - 1]);
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + len(sub(P[i], P[i - 1])));
  const out = [], T = L[L.length - 1] || 1e-9; let j = 0;
  for (let k = 0; k < n; k++) {
    const d = (T * k) / (n - 1); while (j < P.length - 2 && L[j + 1] < d) j++;
    const u = (d - L[j]) / ((L[j + 1] - L[j]) || 1e-9); out.push(mix(P[j], P[j + 1], clamp(u, 0, 1)));
  }
  return out;
}
/* ring axes along a curve by parallel transport, starting from a given sideways axis */
function frames(C, side0) {
  const n = C.length, X = [], Y = [];
  let t = norm(sub(C[1], C[0])), x = norm(sub(side0, sc(t, dot(side0, t))));
  for (let i = 0; i < n; i++) {
    const tn = i === 0 ? t : norm(sub(C[Math.min(n - 1, i + 1)], C[i - 1]));
    x = norm(sub(x, sc(tn, dot(x, tn)))); const y = cross(tn, x); X.push(x); Y.push(y); t = tn;
  }
  return { X, Y };
}
/* a radius profile from keyframes [[s, r], ...] */
function profile(keys) {
  return (s) => { let i = 0; while (i < keys.length - 2 && s > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], u = clamp((s - a[0]) / (b[0] - a[0]), 0, 1), e = u * u * (3 - 2 * u); return a[1] + (b[1] - a[1]) * e; };
}

/* ── the foot: lofted from a bare footprint, the toes hinged at the ball ────────────────────────── */
const FOOT = (() => {   // half-width, offset toward the big toe, top height — along the foot from heel (0) to toe tip (1), in foot lengths
  const hw = profile([[0, 0.02], [0.04, 0.085], [0.13, 0.12], [0.35, 0.135], [0.55, 0.16], [0.72, 0.185], [0.84, 0.175], [0.94, 0.13], [1, 0.03]]);
  const off = profile([[0, 0], [0.5, 0.005], [0.75, 0.012], [0.97, 0.05], [1, 0.05]]);
  const ht = profile([[0, 0.05], [0.06, 0.2], [0.18, 0.27], [0.3, 0.28], [0.5, 0.21], [0.72, 0.13], [0.86, 0.085], [0.97, 0.05], [1, 0.02]]);
  return { hw, off, ht };
})();
class Foot {
  constructor(side, body, mat) {
    this.side = side; this.b = body; this.R = 26; this.S = 14;
    const L = body.foot; this.base = [];
    for (let i = 0; i < this.R; i++) {
      const u = Math.pow(i / (this.R - 1), 0.95), x = (u - body.ballAt) * L, w = FOOT.hw(u) * L, o = FOOT.off(u) * L * (side === 'L' ? 1 : -1), h = FOOT.ht(u) * L;
      for (let j = 0; j < this.S; j++) {
        const ph = (j / this.S) * TAU, co = Math.cos(ph), si = Math.sin(ph);
        const y = o + w * Math.sign(co) * Math.pow(Math.abs(co), 0.75), z = Math.max(0.0015, h * 0.5 * (1 + Math.sign(si) * Math.pow(Math.abs(si), 0.8)) - (si < 0 ? h * 0.12 * (1 - Math.abs(si)) : 0));
        this.base.push([x, y, si < -0.2 ? 0.0015 + 0.004 * (1 + si) : z]);
      }
    }
    const idx = [];
    for (let i = 0; i < this.R - 1; i++) for (let j = 0; j < this.S; j++) { const a = i * this.S + j, b = i * this.S + (j + 1) % this.S, c = (i + 1) * this.S + (j + 1) % this.S, d = (i + 1) * this.S + j; idx.push(a, d, b, b, d, c); }
    const n0 = this.R * this.S; this.base.push([(-body.ballAt) * L - 0.002, 0, 0.012 * L], [(1 - body.ballAt) * L + 0.001, FOOT.off(1) * L * (side === 'L' ? 1 : -1), 0.01]);
    for (let j = 0; j < this.S; j++) { idx.push(n0, j, (j + 1) % this.S); idx.push(n0 + 1, (this.R - 1) * this.S + (j + 1) % this.S, (this.R - 1) * this.S + j); }
    this.pos = new Float32Array(this.base.length * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
    this.geo = g; this.mesh = new THREE.Mesh(g, mat); this.mesh.castShadow = true; this.mesh.frustumCulled = false;
  }
  set(f) {   // f: the model's foot state {p (ball), yaw, alpha (heel up +), toe (toe bend)}
    const L = this.b.foot, ca = Math.cos(f.yaw), sa = Math.sin(f.yaw), P = this.pos, hx = -this.b.ballAt * L;
    for (let k = 0; k < this.base.length; k++) {
      let [x, y, z] = this.base[k];
      if (f.alpha >= 0) { const a = x < 0 ? f.alpha : f.alpha - f.toe, c = Math.cos(a), s = Math.sin(a); const X = x * c + z * s, Z = -x * s + z * c; x = X; z = Z; }
      else { const a = -f.alpha, c = Math.cos(a), s = Math.sin(a), rx = x - hx; const X = hx + rx * c - z * s, Z = rx * s + z * c; x = X; z = Z; }
      P[k * 3] = f.p[0] + ca * x - sa * y; P[k * 3 + 1] = f.p[1] + sa * x + ca * y; P[k * 3 + 2] = f.p[2] + z;
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals();
  }
}

/* ── materials ──────────────────────────────────────────────────────────────────────────────── */
function skinMaterial(color) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: 0.52, metalness: 0, sheen: 0.6, sheenRoughness: 0.5, sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.4), clearcoat: 0.08, clearcoatRoughness: 0.6 });
}
function glassMaterial(color) {   // translucent skin with a lit rim, so muscles and joints show inside
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.FrontSide, clearcoat: 0.3 });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      float fr = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.2);
      gl_FragColor.a = clamp(gl_FragColor.a + fr * 0.55, 0.0, 0.85);
      gl_FragColor.rgb += fr * 0.18;`);
  };
  return m;
}

/* ── one dancer ─────────────────────────────────────────────────────────────────────────────── */
const MUSCLE_DEF = [   // [name, from joint, to joint, from, to (fractions along), radius, where (front|back|out|in|up), depth]
  ['glute_max', 'hip', 'knee', -0.08, 0.26, 0.062, 'back', 0.55], ['glute_med', 'hip', 'knee', -0.14, 0.12, 0.045, 'out', 0.6], ['iliopsoas', 'hip', 'knee', -0.06, 0.2, 0.034, 'front', 0.45],
  ['adductors', 'hip', 'knee', 0.04, 0.62, 0.046, 'in', 0.5], ['quads', 'hip', 'knee', 0.1, 0.96, 0.056, 'front', 0.55], ['hamstrings', 'hip', 'knee', 0.14, 0.98, 0.046, 'back', 0.5],
  ['gastroc', 'knee', 'ankle', 0.02, 0.56, 0.046, 'back', 0.55], ['soleus', 'knee', 'ankle', 0.3, 0.86, 0.036, 'back', 0.45], ['tib_ant', 'knee', 'ankle', 0.06, 0.84, 0.024, 'front', 0.6],
  ['deltoid', 'sh', 'elbow', -0.06, 0.36, 0.046, 'out', 0.45], ['biceps', 'sh', 'elbow', 0.22, 0.9, 0.031, 'front', 0.55], ['triceps', 'sh', 'elbow', 0.16, 0.92, 0.032, 'back', 0.55],
  ['forearm', 'elbow', 'wrist', 0.05, 0.62, 0.028, 'front', 0.5]
];
const TRUNK_DEF = [   // [name, from, to, radius, along forward, along left (sign by side), depth]
  ['abs', 'pelvis', 'chest', 0.05, 1, 0, 0.8], ['obliques', 'pelvis', 'chest', 0.04, 0.55, 0.85, 0.8], ['erector', 'pelvis', 'neck', 0.032, -1, 0.3, 0.75],
  ['pectoralis', 'chest', 'sh', 0.045, 1, 0, 0.7], ['latissimus', 'waist', 'sh', 0.045, -1, 0.5, 0.75], ['trapezius', 'neck', 'sh', 0.034, -0.4, 0, 0.7]
];
const LEG = { m: profile([[0, 0.088], [0.08, 0.09], [0.3, 0.074], [0.46, 0.055], [0.5, 0.05], [0.56, 0.05], [0.66, 0.056], [0.78, 0.048], [0.95, 0.034], [1, 0.031]]),
              f: profile([[0, 0.086], [0.08, 0.088], [0.3, 0.07], [0.46, 0.051], [0.5, 0.046], [0.56, 0.046], [0.66, 0.051], [0.78, 0.043], [0.95, 0.03], [1, 0.028]]) };
const ARM = { m: profile([[0, 0.054], [0.12, 0.05], [0.3, 0.043], [0.5, 0.036], [0.56, 0.034], [0.66, 0.037], [0.86, 0.028], [1, 0.025]]),
              f: profile([[0, 0.047], [0.12, 0.043], [0.3, 0.037], [0.5, 0.031], [0.56, 0.029], [0.66, 0.031], [0.86, 0.024], [1, 0.021]]) };
const TORSO = {   // along the torso from below the hips (0) to the neck (1): half-width a, depth in front bf and behind bb (m, at 1.78 / 1.65 m)
  m: { u: [0, 0.12, 0.3, 0.48, 0.62, 0.76, 0.88, 0.95, 1], a: [0.115, 0.163, 0.148, 0.142, 0.156, 0.176, 0.19, 0.12, 0.065],
       bf: [0.07, 0.095, 0.098, 0.1, 0.112, 0.118, 0.085, 0.065, 0.058], bb: [0.085, 0.118, 0.092, 0.088, 0.096, 0.1, 0.092, 0.07, 0.062], fo: [0, 0, 0, 0, 0, 0.004, -0.006, -0.008, 0] },
  f: { u: [0, 0.12, 0.3, 0.48, 0.62, 0.76, 0.88, 0.95, 1], a: [0.122, 0.178, 0.156, 0.118, 0.136, 0.15, 0.162, 0.105, 0.056],
       bf: [0.072, 0.096, 0.095, 0.088, 0.104, 0.13, 0.08, 0.06, 0.052], bb: [0.088, 0.125, 0.098, 0.084, 0.088, 0.094, 0.086, 0.064, 0.055], fo: [0, 0, 0.004, 0, 0.004, 0.008, -0.006, -0.008, 0] } };
function keyed(K, u) { let i = 0; while (i < K.u.length - 2 && u > K.u[i + 1]) i++; const t = clamp((u - K.u[i]) / (K.u[i + 1] - K.u[i]), 0, 1), e = t * t * (3 - 2 * t); return { a: lerp(K.a[i], K.a[i + 1], e), bf: lerp(K.bf[i], K.bf[i + 1], e), bb: lerp(K.bb[i], K.bb[i + 1], e), fo: lerp(K.fo[i], K.fo[i + 1], e) }; }

class Figure {
  constructor(who, scene) {
    this.who = who; this.b = DM.BODIES[who]; this.sex = this.b.sex === 'f' ? 'f' : 'm'; this.k = this.b.H / (this.sex === 'f' ? 1.65 : 1.78);
    this.group = new THREE.Group(); scene.add(this.group);
    this.mats = { opaque: skinMaterial(0xffffff), glass: glassMaterial(0xffffff), hair: new THREE.MeshPhysicalMaterial({ color: 0x2a2018, roughness: 0.62, sheen: 1, sheenColor: new THREE.Color(0x6a5040), sheenRoughness: 0.4 }) };
    const skin = this.mats.opaque;
    this.torso = new Sweep(24, 22, skin, 0.6); this.neck = new Sweep(8, 14, skin, 0);
    this.legs = { L: new Sweep(34, 16, skin, 0.4), R: new Sweep(34, 16, skin, 0.4) };
    this.arms = { L: new Sweep(28, 14, skin, 0.5), R: new Sweep(28, 14, skin, 0.5) };
    this.fingers = { L: [], R: [] };
    ['L', 'R'].forEach((s) => { for (let i = 0; i < 5; i++) this.fingers[s].push(new Sweep(8, 7, skin, 0.9)); });
    this.palms = { L: new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), skin), R: new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), skin) };
    this.head = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 30), skin);
    this.nose = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), skin);
    this.hair = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 24, 0, TAU, 0, Math.PI * (this.sex === 'f' ? 0.6 : 0.52)).rotateX(Math.PI / 2), this.mats.hair);   // a cap round +z
    this.bun = this.sex === 'f' ? new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), this.mats.hair) : null;
    this.jaw = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), skin);
    this.ears = { L: new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), skin), R: new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), skin) };
    this.eyeMat = new THREE.MeshPhysicalMaterial({ color: 0x1a1410, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 });
    this.eyes = { L: new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), this.eyeMat), R: new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), this.eyeMat) };
    this.brows = { L: new THREE.Mesh(new THREE.CapsuleGeometry(1, 2.2, 4, 8).rotateZ(Math.PI / 2), this.mats.hair), R: new THREE.Mesh(new THREE.CapsuleGeometry(1, 2.2, 4, 8).rotateZ(Math.PI / 2), this.mats.hair) };
    this.feet = { L: new Foot('L', this.b, skin), R: new Foot('R', this.b, skin) };
    this.skinMeshes = [this.torso.mesh, this.neck.mesh, this.legs.L.mesh, this.legs.R.mesh, this.arms.L.mesh, this.arms.R.mesh, this.palms.L, this.palms.R, this.head, this.nose, this.jaw, this.ears.L, this.ears.R, this.feet.L.mesh, this.feet.R.mesh]
      .concat(this.fingers.L.map((f) => f.mesh)).concat(this.fingers.R.map((f) => f.mesh));
    this.skinMeshes.forEach((m) => { m.castShadow = true; m.matrixAutoUpdate = m.matrixAutoUpdate; this.group.add(m); });
    [this.head, this.nose, this.hair, this.palms.L, this.palms.R, this.jaw, this.ears.L, this.ears.R, this.eyes.L, this.eyes.R, this.brows.L, this.brows.R].concat(this.bun ? [this.bun] : []).forEach((m) => { m.matrixAutoUpdate = false; m.castShadow = true; this.group.add(m); });
    // muscles
    this.muscles = [];
    ['L', 'R'].forEach((s) => {
      MUSCLE_DEF.forEach((d) => this.muscles.push({ d, s, kind: 'limb', sw: new Sweep(12, 10, new THREE.MeshStandardMaterial({ color: 0x5a1410, roughness: 0.55, emissive: 0xff5a1e, emissiveIntensity: 0 }), 0.7) }));
      TRUNK_DEF.forEach((d) => { if (d[0] === 'abs' && s === 'R') return; this.muscles.push({ d, s, kind: 'trunk', sw: new Sweep(12, 10, new THREE.MeshStandardMaterial({ color: 0x5a1410, roughness: 0.55, emissive: 0xff5a1e, emissiveIntensity: 0 }), 0.7) }); });
    });
    this.muscles.forEach((m) => { m.sw.mesh.castShadow = false; this.group.add(m.sw.mesh); });
    // joints and bones
    this.jointMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff1d0, emissiveIntensity: 1.6, roughness: 0.3 });
    this.boneMat = new THREE.MeshStandardMaterial({ color: 0xf0e6d0, emissive: 0xd8c8a0, emissiveIntensity: 0.5, roughness: 0.5, transparent: true, opacity: 0.85 });
    this.joints = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), this.jointMat, 80); this.joints.frustumCulled = false; this.group.add(this.joints);
    this.bones = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1).rotateX(Math.PI / 2).translate(0, 0, 0.5), this.boneMat, 80); this.bones.frustumCulled = false; this.group.add(this.bones);
    this.gaze = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.09, 12).rotateX(-Math.PI / 2).translate(0, 0, 0.045), this.jointMat); this.gaze.matrixAutoUpdate = false; this.group.add(this.gaze);
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._v = new THREE.Vector3(); this._s = new THREE.Vector3();
  }
  colours(isMe, ghost) {
    const p = isMe ? PAL.me : PAL.partner;
    this.mats.opaque.color.setHex(p.skin); this.mats.opaque.sheenColor.setHex(p.skin).lerp(new THREE.Color(0xffffff), 0.4);
    this.mats.glass.color.setHex(p.skin);
    this.mats.hair.color.setHex(p.hair);
    this.ghost = ghost;
  }
  basis(mesh, P, X, Y, Z, sx, sy, sz) {   // place a mesh with axes X (sideways), Y (forward), Z (up) and scales
    this._m.set(X[0] * sx, Y[0] * sy, Z[0] * sz, P[0], X[1] * sx, Y[1] * sy, Z[1] * sz, P[1], X[2] * sx, Y[2] * sy, Z[2] * sz, P[2], 0, 0, 0, 1);
    mesh.matrix.copy(this._m); mesh.matrixWorldNeedsUpdate = true;
  }
  update(J, K, A, show) {
    const k = this.k, sex = this.sex, b = this.b;
    // skin: opaque, or glass when the inside is shown, or a faint ghost
    const glass = show.inside || this.ghost, mat = glass ? this.mats.glass : this.mats.opaque;
    this.mats.glass.opacity = this.ghost && !show.inside ? 0.07 : 0.16;
    this.skinMeshes.forEach((m) => { m.material = mat; m.visible = show.figure || glass; m.castShadow = !glass; });
    this.hair.material = this.mats.hair; this.hair.visible = show.figure && !this.ghost; if (this.bun) this.bun.visible = show.figure && !this.ghost;
    const face = show.figure && !glass; ['L', 'R'].forEach((s) => { this.eyes[s].visible = face; this.brows[s].visible = face; });
    // legs
    ['L', 'R'].forEach((s) => {
      const C = chain([J['hip' + s], J['knee' + s], J['ankle' + s]], 0.06 * k, 34), lat = sc(K.pf.l, s === 'L' ? 1 : -1), F = frames(C, lat), prof = LEG[sex];
      const Am = [], Bm = []; for (let i = 0; i < C.length; i++) { const u = i / (C.length - 1), r = prof(u) * k; Am.push(r * (u < 0.45 ? 1.04 : 1)); Bm.push(r * (u < 0.45 ? 0.97 : 1)); }
      this.legs[s].set(C, F.X, F.Y, Am, Bm); this['legC' + s] = C; this['legF' + s] = F;
      this.feet[s].set(K.feet[s]);
    });
    // torso: through pelvis, waist, chest, shoulders, neck; its rings turn from the hips' frame to the chest's
    const shC = mix(J.shL, J.shR, 0.5), base = add(J.pelvis, sc(K.pf.u, -0.075 * k));
    const curve = new THREE.CatmullRomCurve3([v3(base), v3(J.pelvis), v3(J.waist), v3(J.chest), v3(mix(J.chest, shC, 0.55)), v3(shC), v3(J.neck)], false, 'centripetal');
    const TK = TORSO[sex], C = [], X = [], Y = [], Aa = [], Bf = [], Bb = [], n = this.torso.r;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), p = curve.getPointAt(u), tg = curve.getTangentAt(u), w = clamp((u - 0.12) / 0.55, 0, 1), e = w * w * (3 - 2 * w);
      let l = norm(mix(K.pf.l, J.frame.l, e)), t = [tg.x, tg.y, tg.z]; l = norm(sub(l, sc(t, dot(l, t)))); const f = cross(l, t);
      const kk = keyed(TK, u); C.push(add([p.x, p.y, p.z], sc(f, kk.fo * k))); X.push(l); Y.push(f); Aa.push(kk.a * k); Bf.push(kk.bf * k); Bb.push(kk.bb * k);
    }
    this.torso.set(C, X, Y, Aa, Bf, Bb, 2.15); this.torsoC = C; this.torsoF = { X, Y };
    // neck and head
    const hf = J.headF, headBase = add(J.head, sc(hf.u, -0.085 * k));
    const nc = chain([J.neck, mix(J.neck, headBase, 0.5), headBase], 0.02, 8), nf = frames(nc, J.frame.l), nr = sex === 'f' ? 0.047 : 0.055;
    this.neck.set(nc, nf.X, nf.Y, nc.map(() => nr * k), nc.map(() => nr * k * 0.95));
    const hs = sex === 'f' ? [0.072, 0.09, 0.11] : [0.077, 0.096, 0.118];
    this.basis(this.head, J.head, hf.l, hf.f, hf.u, hs[0] * k, hs[1] * k, hs[2] * k);
    this.basis(this.nose, add(add(J.head, sc(hf.f, hs[1] * k * 0.93)), sc(hf.u, -0.012 * k)), hf.l, hf.f, hf.u, 0.012 * k, 0.018 * k, 0.022 * k);
    { const tb = sex === 'f' ? 0.62 : 0.5, cu = Math.cos(tb), su = Math.sin(tb), hu = norm(sub(sc(hf.u, cu), sc(hf.f, su))), hfw = norm(add(sc(hf.f, cu), sc(hf.u, su)));   // the cap tipped back: hairline above the brow, low at the nape
      this.basis(this.hair, add(add(J.head, sc(hf.u, 0.006 * k)), sc(hf.f, -0.006 * k)), hf.l, hfw, hu, hs[0] * k * 1.08, hs[1] * k * 1.07, hs[2] * k * 1.05); }
    if (this.bun) this.basis(this.bun, add(add(J.head, sc(hf.u, 0.07 * k)), sc(hf.f, -0.085 * k)), hf.l, hf.f, hf.u, 0.04 * k, 0.04 * k, 0.038 * k);
    const at = (fw, up, lf) => add(add(add(J.head, sc(hf.f, fw * k)), sc(hf.u, up * k)), sc(hf.l, lf * k)), fem = sex === 'f';
    this.basis(this.jaw, at(0.022, -0.05, 0), hf.l, hf.f, hf.u, (fem ? 0.056 : 0.064) * k, (fem ? 0.066 : 0.072) * k, (fem ? 0.06 : 0.066) * k);
    ['L', 'R'].forEach((s) => { const sg = s === 'L' ? 1 : -1;
      this.basis(this.ears[s], at(-0.004, 0.0, sg * hs[0] * 0.98), hf.l, hf.f, hf.u, 0.009 * k, 0.019 * k, 0.027 * k);
      this.basis(this.eyes[s], at(hs[1] * 0.84, 0.014, sg * 0.031), hf.l, hf.f, hf.u, 0.0085 * k, 0.006 * k, (fem ? 0.0105 : 0.0095) * k);
      this.basis(this.brows[s], at(hs[1] * 0.86, 0.034, sg * 0.032), hf.l, hf.f, hf.u, 0.0042 * k, 0.003 * k, 0.0035 * k);
    });
    // arms, hands, fingers
    ['L', 'R'].forEach((s) => {
      const C2 = chain([J['sh' + s], J['elbow' + s], J['wrist' + s]], 0.045 * k, 28), F2 = frames(C2, J.frame.u), prof = ARM[sex];
      const r = C2.map((_, i) => prof(i / (C2.length - 1)) * k); this.arms[s].set(C2, F2.X, F2.Y, r, r.map((x) => x * 0.94)); this['armC' + s] = C2; this['armF' + s] = F2;
      const H = J['hand' + s], pc = add(H.W, sc(H.d, 0.04 * k));
      this.basis(this.palms[s], pc, H.s, H.d, H.n, (sex === 'f' ? 0.036 : 0.041) * k, (sex === 'f' ? 0.05 : 0.055) * k, 0.017 * k);
      J['fingers' + s].forEach((fg, i) => { const c = chain(fg, 0.008, 8), ff = frames(c, H.n), rr = (i === 4 ? 0.0095 : 0.0082) * k * (sex === 'f' ? 0.9 : 1); this.fingers[s][i].set(c, ff.X, ff.Y, c.map((_, q) => rr * (1 - 0.3 * q / 7)), c.map((_, q) => rr * (1 - 0.3 * q / 7))); });
    });
    // muscles
    const MU = this.muscles;
    MU.forEach((m) => { m.sw.mesh.visible = !!show.muscles; });
    if (show.muscles) MU.forEach((m) => {
      const d = m.d, s = m.s, act = A ? A[d[0] + s] || 0 : 0;
      let P0, P1, axisF, axisO, limbR;
      if (m.kind === 'limb') {
        const a = J[d[1] + s], c = J[d[2] + s], seg = sub(c, a);
        P0 = add(a, sc(seg, d[3])); P1 = add(a, sc(seg, d[4]));
        const isLeg = d[1] === 'hip' || d[1] === 'knee', segN = norm(seg);
        // forward for a leg: the way the knee points; for an arm: away from the bend; outward: away from the body's midline
        let fwd = isLeg ? norm(sub(add(J['knee' + s], sc(K.pf.f, 0.0)), mix(J['hip' + s], J['ankle' + s], 0.5))) : norm(cross(norm(sub(J['elbow' + s], J['sh' + s])), norm(sub(J['wrist' + s], J['elbow' + s]))));
        if (isLeg && len(sub(J['knee' + s], mix(J['hip' + s], J['ankle' + s], 0.5))) < 0.01) fwd = K.pf.f;
        if (!isLeg) fwd = norm(cross(fwd, segN)); fwd = norm(sub(fwd, sc(segN, dot(fwd, segN))));
        let out = norm(cross(segN, fwd)); if (dot(out, sub(J['hip' + s] || J['sh' + s], J.pelvis)) < 0 && isLeg) out = sc(out, -1);
        if (!isLeg && dot(out, sub(J['sh' + s], J.chest)) < 0) out = sc(out, -1);
        axisF = fwd; axisO = out; limbR = (isLeg ? (d[1] === 'hip' ? 0.07 : 0.045) : (d[1] === 'sh' ? 0.04 : 0.032)) * k;
        const dirv = d[6] === 'front' ? axisF : d[6] === 'back' ? sc(axisF, -1) : d[6] === 'out' ? axisO : d[6] === 'in' ? sc(axisO, -1) : [0, 0, 1];
        const off = sc(dirv, limbR * d[7]); P0 = add(P0, off); P1 = add(P1, off);
        this._muscle(m, P0, P1, segN, dirv, d[5] * k, act);
      } else {
        const a = d[1] === 'sh' ? J['sh' + s] : J[d[1]], c = d[2] === 'sh' ? J['sh' + s] : J[d[2]], fr = J.frame, side = s === 'L' ? 1 : -1;
        const sideOff = d[0] === 'abs' ? 0 : side;
        const off = add(sc(fr.f, d[4] * 0.09 * k * d[6]), sc(fr.l, d[5] * sideOff * 0.07 * k));
        let P0b = add(a, off), P1b = add(c, d[2] === 'sh' ? sc(off, 0.4) : off);
        if (d[0] === 'pectoralis') { P0b = add(add(J.chest, sc(fr.f, 0.085 * k)), sc(fr.l, side * 0.035 * k)); P1b = add(add(J['sh' + s], sc(fr.f, 0.02 * k)), sc(fr.u, -0.03 * k)); }
        if (d[0] === 'latissimus') { P0b = add(add(J.waist, sc(fr.f, -0.07 * k)), sc(fr.l, side * 0.06 * k)); P1b = add(add(J['sh' + s], sc(fr.f, -0.03 * k)), sc(fr.u, -0.07 * k)); }
        if (d[0] === 'trapezius') { P0b = add(add(J.neck, sc(fr.f, -0.035 * k)), sc(fr.u, 0.02 * k)); P1b = add(add(J['sh' + s], sc(fr.f, -0.02 * k)), sc(fr.u, 0.03 * k)); }
        const segN = norm(sub(P1b, P0b)), outw = d[0] === 'erector' || d[0] === 'latissimus' || d[0] === 'trapezius' ? sc(fr.f, -1) : fr.f;
        this._muscle(m, P0b, P1b, segN, outw, d[3] * k, d[0] === 'abs' ? Math.max(A ? A.absL || 0 : 0, A ? A.absR || 0 : 0) : act);
      }
    });
    // joints and bones, by layer
    this._joints(J, show);
  }
  _muscle(m, P0, P1, t, out, r, act) {
    const n = m.sw.r, C = [], X = [], Y = [], Ar = [], Br = [];
    const x = norm(cross(t, out)), y = norm(cross(x, t));
    for (let i = 0; i < n; i++) { const u = i / (n - 1), bulge = Math.pow(Math.sin(Math.PI * clamp(u, 0.02, 0.98)), 0.7), c = mix(P0, P1, u); C.push(add(c, sc(y, r * 0.25 * bulge))); X.push(x); Y.push(y); Ar.push(r * (0.18 + 0.82 * bulge) * 1.15); Br.push(r * (0.18 + 0.82 * bulge) * 0.75); }
    m.sw.set(C, X, Y, Ar, Br);
    const a = clamp(act * 2.2, 0, 1), mt = m.sw.mesh.material;
    mt.emissiveIntensity = 0.04 + 2.6 * a * a; mt.color.setRGB(0.32 + 0.4 * a, 0.08 + 0.1 * a, 0.06);
  }
  _joints(J, show) {
    let ni = 0, nb = 0; const jm = this.joints, bm = this.bones, M = this._m, k = this.k;
    const put = (p, r) => { if (ni >= 80) return; M.makeScale(r, r, r).setPosition(p[0], p[1], p[2]); jm.setMatrixAt(ni++, M); };
    const bone = (a, c, r) => { if (nb >= 80) return; const d = sub(c, a), L = len(d); if (L < 1e-4) return; this._v.set(d[0] / L, d[1] / L, d[2] / L); this._q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), this._v); this._s.set(r, r, L); M.compose(new THREE.Vector3(a[0], a[1], a[2]), this._q, this._s); bm.setMatrixAt(nb++, M); };
    const S = show;
    const pts = [];
    if (S.ankles) ['L', 'R'].forEach((s) => { put(J['ankle' + s], 0.016 * k); pts.push(['ankle' + s, 'knee' + s]); bone(J['ankle' + s], J['ball' + s], 0.006); bone(J['heel' + s], J['ball' + s], 0.006); bone(J['ball' + s], J['toe' + s], 0.005); });
    if (S.knees) ['L', 'R'].forEach((s) => { put(J['knee' + s], 0.019 * k); bone(J['knee' + s], J['ankle' + s], 0.009); });
    if (S.hips) { ['L', 'R'].forEach((s) => { put(J['hip' + s], 0.02 * k); bone(J['hip' + s], J['knee' + s], 0.011); }); bone(J.hipL, J.hipR, 0.008); }
    if (S.torso) { put(J.pelvis, 0.017 * k); put(J.waist, 0.015 * k); put(J.chest, 0.016 * k); put(J.neck, 0.014 * k); bone(J.pelvis, J.waist, 0.009); bone(J.waist, J.chest, 0.009); bone(J.chest, J.neck, 0.008); }
    if (S.shoulders) { ['L', 'R'].forEach((s) => { put(J['sh' + s], 0.018 * k); bone(J['sh' + s], J['elbow' + s], 0.009); }); bone(J.shL, J.shR, 0.008); }
    if (S.elbows) ['L', 'R'].forEach((s) => { put(J['elbow' + s], 0.016 * k); bone(J['elbow' + s], J['wrist' + s], 0.008); });
    if (S.wrists) ['L', 'R'].forEach((s) => put(J['wrist' + s], 0.013 * k));
    if (S.fingers) ['L', 'R'].forEach((s) => J['fingers' + s].forEach((fg) => { for (let i = 0; i < fg.length; i++) { if (i < fg.length - 1) put(fg[i], 0.0055 * k); if (i) bone(fg[i - 1], fg[i], 0.0028); } if (S.wrists) bone(J['wrist' + s], fg[0], 0.003); }));
    if (S.head) { put(J.head, 0.018 * k); bone(J.neck, J.head, 0.007); }
    jm.count = ni; bm.count = nb; jm.instanceMatrix.needsUpdate = true; bm.instanceMatrix.needsUpdate = true;
    this.gaze.visible = !!S.head;
    if (S.head) { const hf = J.headF, p = add(add(J.head, sc(hf.f, 0.11 * k)), sc(hf.u, -0.01)); this.basis(this.gaze, p, hf.l, hf.u, hf.f, 1, 1, 1); this.gaze.matrix.makeBasis(v3(hf.l), v3(hf.u), v3(hf.f)).setPosition(p[0], p[1], p[2]); }
  }
  visible(v) { this.group.visible = v; }
}

/* ── the floor and what's drawn on it ──────────────────────────────────────────────────────── */
function floorTexture() {   // a dark dance floor: long boards, faint grain
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
  g.fillStyle = '#17130f'; g.fillRect(0, 0, 1024, 1024);
  for (let r = 0; r < 16; r++) {
    let x = -((r * 173) % 400);
    while (x < 1024) { const w = 260 + ((r * 31 + x) % 7) * 40, sh = 18 + ((r * 13 + x * 7) % 11); g.fillStyle = `rgb(${sh + 6},${sh},${sh - 6 > 0 ? sh - 6 : 0})`; g.fillRect(x + 1, r * 64 + 1, w - 2, 62);
      g.globalAlpha = 0.07; for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? '#000' : '#3a2e22'; g.fillRect(x + 4, r * 64 + 6 + k * 9, w - 8, 2); } g.globalAlpha = 1; x += w; }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function blobTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.75)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); return t;
}
function footOutline(L, ballAt, side) {   // the sole's outline, for marks on the floor (ball-referenced, foot lengths → metres)
  const pts = [], n = 40;
  for (let i = 0; i <= n; i++) { const u = i / n; pts.push([(u - ballAt) * L, (FOOT.off(u) * (side === 'L' ? 1 : -1) - FOOT.hw(u) * 0.92) * L]); }
  for (let i = n; i >= 0; i--) { const u = i / n; pts.push([(u - ballAt) * L, (FOOT.off(u) * (side === 'L' ? 1 : -1) + FOOT.hw(u) * 0.92) * L]); }
  return pts;
}

/* ── the view ───────────────────────────────────────────────────────────────────────────────── */
const R = { ready: false };
export function init(canvas, onDirty) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x060608); scene.fog = new THREE.Fog(0x060608, 9, 22);
  const pm = new THREE.PMREMGenerator(renderer); const env = pm.fromScene(new THREE.RoomEnvironment(), 0.04).texture; scene.environment = env; scene.environmentIntensity = 0.35;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 80); camera.up.set(0, 0, 1);
  // light: a warm key from the front left, a cool rim from behind, sky and floor bounce
  const hemi = new THREE.HemisphereLight(0xb9c6dc, 0x2a2018, 0.55); hemi.position.set(0, 0, 1); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff0dc, 2.4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  const sc_ = key.shadow.camera; sc_.left = -2.2; sc_.right = 2.2; sc_.top = 2.2; sc_.bottom = -2.2; sc_.near = 0.5; sc_.far = 14; key.shadow.radius = 4; scene.add(key); scene.add(key.target);
  const rim = new THREE.DirectionalLight(0xbcd2ff, 1.1); scene.add(rim); scene.add(rim.target);
  const fill = new THREE.DirectionalLight(0xffe6c8, 0.35); scene.add(fill); scene.add(fill.target);
  // floor: an enclosed 5 m floor, and a wide one for figures danced in place that travel (the view follows)
  const ftex = floorTexture(); ftex.repeat.set(2.5, 2.5);
  const floorMat = new THREE.MeshStandardMaterial({ map: ftex, roughness: 0.62, metalness: 0.0, envMapIntensity: 0.18 });
  const room = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), floorMat); room.receiveShadow = true; scene.add(room);
  const wideTex = floorTexture(); wideTex.repeat.set(30, 30);
  const wide = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: wideTex, roughness: 0.62, envMapIntensity: 0.18 })); wide.receiveShadow = true; wide.position.z = -0.001; scene.add(wide);
  const border = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(5, 5, 0.001)), new THREE.LineBasicMaterial({ color: 0x5a5244 })); border.position.z = 0.002; scene.add(border);
  const lattice = new THREE.Group(); scene.add(lattice);
  const lodLine = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: 0x4a473f, dashSize: 0.08, gapSize: 0.1 })); scene.add(lodLine);
  { const pts = []; const L = DM.lodLength(); for (let i = 0; i <= 240; i++) { const p = DM.lodPoint(i * L / 240); pts.push(new THREE.Vector3(p.x, p.y, 0.003)); } lodLine.geometry.setFromPoints(pts); lodLine.computeLineDistances(); }
  const rosette = new THREE.Group(); scene.add(rosette);
  // pressure under the feet
  const blob = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), 64);
  blob.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(64 * 3), 3); blob.frustumCulled = false; blob.renderOrder = 2; scene.add(blob);
  // where the feet go next
  const marks = new THREE.Group(); scene.add(marks);
  const composer = new THREE.EffectComposer(renderer);
  composer.addPass(new THREE.RenderPass(scene, camera));
  const bloom = new THREE.UnrealBloomPass(new THREE.Vector2(512, 512), 0.75, 0.55, 0.86); composer.addPass(bloom);
  composer.addPass(new THREE.OutputPass());
  Object.assign(R, { canvas, renderer, scene, camera, composer, bloom, key, rim, fill, hemi, room, wide, border, lattice, lodLine, rosette, blob, marks, ready: true, onDirty: onDirty || (() => {}),
    cam: { yaw: 0, pitch: 0.62, zoom: 1 }, target: null, figures: { lead: new Figure('lead', scene), follow: new Figure('follow', scene) }, latticeKey: '', lastState: null });
  orbit(canvas);
  resize();
  return R;
}
export function resize() {
  if (!R.ready) return;
  const r = R.canvas.getBoundingClientRect(), w = Math.max(2, Math.round(r.width)), h = Math.max(2, Math.round(r.height));
  R.renderer.setSize(w, h, false); R.composer.setSize(w, h); R.camera.aspect = w / h; R.camera.updateProjectionMatrix();
  R.bloom.resolution.set(w, h);
}
function orbit(cv) {
  const pts = {};
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); pts[e.pointerId] = [e.clientX, e.clientY]; });
  cv.addEventListener('pointermove', (e) => {
    if (!pts[e.pointerId]) return; const ids = Object.keys(pts);
    if (ids.length === 2) { const o = ids[0] == e.pointerId ? pts[ids[1]] : pts[ids[0]], p0 = pts[e.pointerId], d0 = Math.hypot(p0[0] - o[0], p0[1] - o[1]), d1 = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (d0 > 0) R.cam.zoom = clamp(R.cam.zoom * d1 / d0, 0.35, 4); }
    else { R.cam.yaw += (e.clientX - pts[e.pointerId][0]) * 0.008; R.cam.pitch = clamp(R.cam.pitch + (e.clientY - pts[e.pointerId][1]) * 0.006, 0.05, 1.5); }
    pts[e.pointerId] = [e.clientX, e.clientY]; R.onDirty();
  });
  const up = (e) => { delete pts[e.pointerId]; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); R.cam.zoom = clamp(R.cam.zoom * Math.exp(-e.deltaY * 0.0015), 0.35, 4); R.onDirty(); }, { passive: false });
  cv.addEventListener('dblclick', () => { R.cam.yaw = 0; R.cam.pitch = 0.62; R.cam.zoom = 1; R.onDirty(); });
}
function buildLattice(fold, endless) {
  const key = fold + (endless ? 'E' : 'R'); if (key === R.latticeKey) return; R.latticeKey = key;
  R.lattice.clear();
  const dirs = fold === 6 || fold === 3 ? [Math.PI / 2, Math.PI / 6, 5 * Math.PI / 6] : fold === 4 ? [0, Math.PI / 2] : [];
  if (!dirs.length) return;
  const sp = 0.3, lsp = dirs.length === 3 ? sp * Math.sqrt(3) / 2 : sp, Rg = endless ? 4.5 : 2.5, pos = [];
  dirs.forEach((th) => {
    const dx = Math.cos(th), dy = Math.sin(th), nx = -dy, ny = dx;
    for (let o = -Math.ceil(Rg / lsp) * lsp; o <= Rg + 1e-9; o += lsp) {
      const px = nx * o, py = ny * o; let t0 = -9, t1 = 9;
      if (!endless) { [[dx, -2.5 - px], [-dx, px - 2.5], [dy, -2.5 - py], [-dy, py - 2.5]].forEach((c) => { if (Math.abs(c[0]) < 1e-9) { if (c[1] > 0) t1 = -1; return; } const tt = c[1] / c[0]; if (c[0] > 0) t0 = Math.max(t0, tt); else t1 = Math.min(t1, tt); }); }
      else { const hw = Math.sqrt(Math.max(0, Rg * Rg - o * o)); t0 = -hw; t1 = hw; }
      if (t1 > t0) pos.push(px + dx * t0, py + dy * t0, 0.0015, px + dx * t1, py + dy * t1, 0.0015);
    }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const m = new THREE.LineBasicMaterial({ color: 0x8a8070, transparent: true, opacity: endless ? 0.16 : 0.13 });
  R.lattice.add(new THREE.LineSegments(g, m)); R.latticePeriod = dirs.length === 3 ? [sp, sp * Math.sqrt(3)] : [sp, sp];
}
function updateRosette(C, th, fold) {
  const g = R.rosette; g.clear();
  const m = new THREE.LineBasicMaterial({ color: 0xc8be9f, transparent: true, opacity: 0.12 }), mStrong = new THREE.LineBasicMaterial({ color: 0xc8be9f, transparent: true, opacity: 0.28 });
  [0.25, 0.5, 0.75, 1.0].forEach((r, i) => { const pts = []; for (let k = 0; k <= 64; k++) pts.push(new THREE.Vector3(r * Math.cos(k * TAU / 64), r * Math.sin(k * TAU / 64), 0)); g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), i === 1 ? mStrong : m)); });
  const sp = fold || 8, spk = [];
  for (let k = 0; k < sp; k++) { const a = th + k * TAU / sp; spk.push(new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(a), Math.sin(a), 0)); }
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(spk), m));
  const ax = [new THREE.Vector3(-Math.cos(th), -Math.sin(th), 0), new THREE.Vector3(Math.cos(th), Math.sin(th), 0)];
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ax), mStrong));
  g.position.set(C[0], C[1], 0.0025);
}
function sole(L, ballAt, side) { return footOutline(L, ballAt, side); }
function drawMarks(M, st, P) {
  const g = R.marks; g.clear();
  const whoList = [st.me]; if (st.partner) whoList.push(st.me === 'lead' ? 'follow' : 'lead');
  whoList.forEach((who) => {
    const isMe = who === st.me, col = new THREE.Color(isMe ? PAL.me.line : PAL.partner.line), b = DM.BODIES[who];
    const up = DM.upcoming(M, st.t, who, 2);
    up.forEach((u, idx) => {
      const alpha = idx === 0 ? 0.85 : 0.35;
      // the landing: the sole's outline on the floor
      const pts = sole(b.foot, b.ballAt, u.foot).map((q) => { const c = Math.cos(u.yaw), s = Math.sin(u.yaw); return new THREE.Vector3(u.x + c * q[0] - s * q[1], u.y + s * q[0] + c * q[1], 0.004); });
      const ln = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: col, transparent: true, opacity: alpha, dashSize: 0.02, gapSize: 0.014 })); ln.computeLineDistances(); g.add(ln);
      // the path there, from where that foot is now
      if (idx === 0) {   // the path that foot will really take, carried round with the body as it turns
        const pts = DM.pathAhead ? DM.pathAhead(M, st.t, who, u.foot, 32) : [], f = P.K[who].feet[u.foot];
        const path = (pts.length > 1 ? [[f.p[0], f.p[1]]].concat(pts) : [[f.p[0], f.p[1]], [u.x, u.y]]).map((q) => new THREE.Vector3(q[0], q[1], 0.004));
        const pl = new THREE.Line(new THREE.BufferGeometry().setFromPoints(path), new THREE.LineDashedMaterial({ color: col, transparent: true, opacity: 0.55, dashSize: 0.03, gapSize: 0.025 })); pl.computeLineDistances(); g.add(pl);
      }
    });
  });
}
function drawPressure(st, P) {
  const bm = R.blob, M4 = new THREE.Matrix4(); let n = 0;
  const whoList = [st.me]; if (st.partner) whoList.push(st.me === 'lead' ? 'follow' : 'lead');
  whoList.forEach((who) => {
    const isMe = who === st.me, stops = isMe ? PAL.me.heat : PAL.partner.heat;
    ['L', 'R'].forEach((ft) => { (P.P[who][ft] || []).forEach((z) => {
      if (n >= 64) return; const p = z.p; if (p < 0.004) return;
      const s = z.r * 2.4 * (0.75 + 0.5 * Math.min(1, p * 3));
      M4.makeScale(s, s, 1).setPosition(z.x, z.y, 0.003 + n * 0.00001); bm.setMatrixAt(n, M4);
      const c = heat(stops, Math.min(1, p * 2.6)).multiplyScalar(0.35 + 1.4 * Math.min(1, p * 2.2)); bm.setColorAt(n, c); n++;
    }); });
  });
  bm.count = n; bm.instanceMatrix.needsUpdate = true; if (bm.instanceColor) bm.instanceColor.needsUpdate = true;
}

/* st: { M (compiled figure), t (pulses), me ('lead'|'follow'), partner (bool), body {...layers}, labelsOff } */
export function render(st) {
  if (!R.ready) return;
  R.lastState = st;
  const M = st.M;
  if (!M) { R.figures.lead.visible(false); R.figures.follow.visible(false); R.blob.count = 0; R.marks.clear(); R.rosette.clear(); R.lattice.clear(); R.latticeKey = ''; R.composer.render(); return; }
  const P = DM.pose(M, st.t), B = st.body || {};
  const inside = !!(B.muscles || B.ankles || B.knees || B.hips || B.torso || B.shoulders || B.elbows || B.wrists || B.fingers || B.head);
  const bodyOn = B.figure !== false || inside;
  ['lead', 'follow'].forEach((who) => {
    const fg = R.figures[who], isMe = who === st.me, show = Object.assign({}, B, { figure: B.figure !== false, inside });
    fg.colours(isMe, !isMe && !st.partner);
    fg.visible(bodyOn);
    if (bodyOn) fg.update(P.J[who], P.K[who], P.A[who], isMe || st.partner ? show : { figure: true, inside: false });
  });
  drawPressure(st, P);
  drawMarks(M, st, P);
  // floor, lattice, rosette
  const endless = !!M.endless, vc = DM.viewCentre(M, st.t);
  R.room.visible = !endless; R.border.visible = !endless; R.wide.visible = endless; R.lodLine.visible = !!M.route;
  const fold = st.fold || 0; buildLattice(fold, endless);
  if (endless && R.latticePeriod) { const px = R.latticePeriod[0], py = R.latticePeriod[1]; R.lattice.position.set(Math.round(vc[0] / px) * px, Math.round(vc[1] / py) * py, 0); } else R.lattice.position.set(0, 0, 0);
  const cp = P.K.couple; updateRosette(cp.C, cp.th, fold);
  // camera: behind the dancer, forward up the screen; the view follows the couple when the figure travels
  const tz = R.cam.lift !== undefined ? R.cam.lift : bodyOn ? 0.85 : 0.0, dist = (bodyOn ? 5.4 : 2.1) / R.cam.zoom, tgt = new THREE.Vector3(vc[0], vc[1], tz);
  if (M.route) tgt.set(cp.C[0], cp.C[1], tz);
  if (!R.target || st.snap) R.target = tgt.clone(); else R.target.lerp(tgt, 0.25);
  const cy = Math.cos(R.cam.yaw), sy = Math.sin(R.cam.yaw), cpch = Math.cos(R.cam.pitch), spch = Math.sin(R.cam.pitch);
  R.camera.position.set(R.target.x - sy * cpch * dist, R.target.y - cy * cpch * dist, R.target.z + spch * dist);
  R.camera.lookAt(R.target);
  R.key.position.set(R.target.x - 2.2, R.target.y - 3.0, 4.6); R.key.target.position.set(R.target.x, R.target.y, 0.5);
  R.rim.position.set(R.target.x + 1.5, R.target.y + 3.5, 2.6); R.rim.target.position.set(R.target.x, R.target.y, 0.9);
  R.fill.position.set(R.target.x + 3, R.target.y - 1, 1.6); R.fill.target.position.set(R.target.x, R.target.y, 0.8);
  R.bloom.strength = inside ? 0.85 : 0.55;
  R.composer.render();
}
export function info() { return R; }
window.RF3D = { init, render, resize, info };
window.dispatchEvent(new Event('rf3d-ready'));
