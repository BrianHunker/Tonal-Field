/* Rhythm Field · DANCE MODEL
   ─────────────────────────────────────────────────────────────────────────────────────────────
   A couple dancing in hold, computed from the dance's own chart (steps.js) and from the physics of
   two bodies joined by a frame. Nothing here draws; floor3d.js draws what this computes, and
   test/dance-model.test.js checks it against what bodies and floors allow.

   THE STEPS (where the feet go). The couple is two bodies held at a rest offset by the hold (her
   centre a hold's depth in front of his and half a stance to his right: the "four tracks" of closed
   position). For each step one small weighted least-squares problem places the couple: each dancer's
   charted direction, the hold's shape, natural step lengths, the chart's heading (soft, so the body
   may turn less than the feet). The couple turns about its own centre. A step's foot lands under its
   own body; a close comes to rest beside the standing foot, the two parallel at the chart's heading
   (the standing foot pivots on its ball as the other closes); a recovery puts the weight back on the
   foot that stayed. The steady pattern is the state one cycle carries back onto itself. Nothing says
   "the outside partner takes the longer step": a turning frame forces it.

   THE BODIES (how they move between the steps). Each body is an inverted pendulum over its own centre
   of pressure, x'' = κ(t)·(x − p) ± H/m with κ = (g + z'')/z: the pressure rolls from heel to ball as the
   footwork goes and is shared between the feet while the weight moves. The two pendulums are joined by an
   elastic, damped frame (H the hold's force). The body's height is the smoothest curve that follows the
   dance's rise and fall without asking a weighted leg for more than it can reach. A heel rises exactly as
   far as the leg needs; a trailing foot that still can't be reached slides after the body. The torso's
   heading turns steadily (it has rotational inertia) while the feet keep the chart's own headings.

   THE LIMBS. A free foot is carried with the body as it turns (planned in the body's frame) and leaves and
   meets the floor at rest, bowed only as far as it must be to pass the standing foot and the partner's
   feet. Knees by two-bone inverse kinematics; the hip turns a knee aside where the partner's legs are in
   the way. The arms keep the hold (a hand slides along the partner only when it can't reach).

   THE FORCES. Inverse dynamics, one mechanism for every joint (Newton–Euler, from the floor up and from
   the hands in), with segment masses, centres and radii of gyration from Dempster (via Winter). A muscle
   lights in proportion to the moment its joint must make in its direction, over a typical maximal moment.

   WHAT ISN'T DERIVED. The chart itself (steps, feet, timing, turn, footwork, rise and fall, sway); body
   proportions; the frame's stiffness; the style's knee softness and step lengths; how a joint's moment is
   shared among the muscles that can make it; how the hold's force divides between the two hands.
   Dynamics are those of the dance at its own reference tempo, so a slower playback is the same dance in
   slow motion.
   ───────────────────────────────────────────────────────────────────────────────────────────── */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DanceModel = factory();
}(typeof self !== 'undefined' ? self : this, function () {
'use strict';

/* ── numbers ───────────────────────────────────────────────────────────────────────────── */
var PI = Math.PI, DEG = PI / 180, G = 9.81;
function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
function smooth(x) { x = clamp01(x); return x * x * (3 - 2 * x); }
function mjerk(x) { x = clamp01(x); return x * x * x * (10 + x * (-15 + 6 * x)); }   // minimum-jerk profile
function lerp(a, b, u) { return a + (b - a) * u; }
function wrapPi(a) { a = (a + PI) % (2 * PI); if (a < 0) a += 2 * PI; return a - PI; }
function F2(h) { return [Math.cos(h), Math.sin(h)]; }          // forward, for heading h (radians, counter-clockwise from +x)
function R2(h) { return [Math.sin(h), -Math.cos(h)]; }         // right, for heading h
function rot2(v, a) { var c = Math.cos(a), s = Math.sin(a); return [c * v[0] - s * v[1], s * v[0] + c * v[1]]; }
function add3(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function sub3(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function sc3(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross3(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function len3(a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); }
function norm3(a) { var l = len3(a) || 1e-12; return [a[0] / l, a[1] / l, a[2] / l]; }
function lerp3(a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
function madd(p, a, s) { return [p[0] + a[0] * s, p[1] + a[1] * s, p[2] + a[2] * s]; }
function frameAt(p, f, l, u, x, y, z) { return [p[0] + f[0] * x + l[0] * y + u[0] * z, p[1] + f[1] * x + l[1] * y + u[1] * z, p[2] + f[2] * x + l[2] * y + u[2] * z]; }
function zeros(n) { var a = new Array(n); for (var i = 0; i < n; i++) a[i] = 0; return a; }
function unitRow(n, i) { var a = zeros(n); a[i] = 1; return a; }
function smin(a, b, k) { var m = Math.min(a, b); return m - k * Math.log(Math.exp((m - a) / k) + Math.exp((m - b) / k)); }   // smooth minimum

function solveLin(M, v) {   // Gaussian elimination, partial pivoting
  var n = v.length, A = M.map(function (r, i) { return r.slice().concat([v[i]]); }), c, r, k;
  for (c = 0; c < n; c++) {
    var p = c; for (r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    var t = A[c]; A[c] = A[p]; A[p] = t;
    var d = A[c][c]; if (Math.abs(d) < 1e-14) d = 1e-14;
    for (r = c + 1; r < n; r++) { var f = A[r][c] / d; if (!f) continue; for (k = c; k <= n; k++) A[r][k] -= f * A[c][k]; }
  }
  var x = zeros(n);
  for (var i = n - 1; i >= 0; i--) { var s = A[i][n]; for (k = i + 1; k < n; k++) s -= A[i][k] * x[k]; x[i] = s / (Math.abs(A[i][i]) < 1e-14 ? 1e-14 : A[i][i]); }
  return x;
}
function lsq(rows, n) {   // rows: [coefficients, right-hand side, weight] → weighted least squares
  var M = [], v = zeros(n), i, j;
  for (i = 0; i < n; i++) M.push(zeros(n));
  rows.forEach(function (rw) {
    var a = rw[0], b = rw[1], w2 = rw[2] * rw[2];
    for (i = 0; i < n; i++) { if (!a[i]) continue; v[i] += w2 * a[i] * b; for (j = 0; j < n; j++) M[i][j] += w2 * a[i] * a[j]; }
  });
  return solveLin(M, v);
}

/* natural cubic spline through (ts, ys), ts strictly increasing */
function Spline(ts, ys) {
  var n = ts.length, h = [], al = [], l = [1], mu = [0], z = [0], c = zeros(n), b = zeros(n), d = zeros(n), i;
  for (i = 0; i < n - 1; i++) h.push(ts[i + 1] - ts[i]);
  for (i = 1; i < n - 1; i++) al[i] = 3 / h[i] * (ys[i + 1] - ys[i]) - 3 / h[i - 1] * (ys[i] - ys[i - 1]);
  for (i = 1; i < n - 1; i++) { l[i] = 2 * (ts[i + 1] - ts[i - 1]) - h[i - 1] * mu[i - 1]; mu[i] = h[i] / l[i]; z[i] = (al[i] - h[i - 1] * z[i - 1]) / l[i]; }
  for (i = n - 2; i >= 0; i--) { c[i] = z[i] - mu[i] * c[i + 1]; b[i] = (ys[i + 1] - ys[i]) / h[i] - h[i] * (c[i + 1] + 2 * c[i]) / 3; d[i] = (c[i + 1] - c[i]) / (3 * h[i]); }
  this.ts = ts; this.ys = ys; this.b = b; this.c = c; this.d = d;
}
Spline.prototype.seg = function (t) {
  var ts = this.ts, n = ts.length;
  if (t <= ts[0]) return 0; if (t >= ts[n - 1]) return n - 2;
  var lo = 0, hi = n - 2; while (lo < hi) { var m = (lo + hi + 1) >> 1; if (ts[m] <= t) lo = m; else hi = m - 1; }
  return lo;
};
Spline.prototype.at = function (t, der) {
  var i = this.seg(t), x = t - this.ts[i];
  if (!der) return this.ys[i] + x * (this.b[i] + x * (this.c[i] + x * this.d[i]));
  if (der === 1) return this.b[i] + x * (2 * this.c[i] + 3 * x * this.d[i]);
  return 2 * this.c[i] + 6 * x * this.d[i];
};
/* smooth periodic interpolation of keyframes [[t, v], ...] over a period (Catmull-Rom, wrapped) */
function periodicKeys(keys, period) {
  var k = keys.slice().sort(function (a, b) { return a[0] - b[0]; }), n = k.length;
  return function (t) {
    if (n === 1) return k[0][1];
    var u = ((t % period) + period) % period, i = n - 1;
    for (var j = 0; j < n; j++) if (k[j][0] <= u) i = j;
    var get = function (q) { var c = Math.floor(q / n), r = ((q % n) + n) % n; return [k[r][0] + c * period, k[r][1]]; };
    var p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    var s = (u - p1[0]) / (p2[0] - p1[0] || 1), m1 = (p2[1] - p0[1]) / (p2[0] - p0[0]) * (p2[0] - p1[0]), m2 = (p3[1] - p1[1]) / (p3[0] - p1[0]) * (p2[0] - p1[0]);
    var s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * p1[1] + (s3 - 2 * s2 + s) * m1 + (-2 * s3 + 3 * s2) * p2[1] + (s3 - s2) * m2;
  };
}

/* ── the dancers' bodies ──────────────────────────────────────────────────────────────────────
   Segment lengths as fractions of standing height H (Drillis & Contini 1966); segment masses as
   fractions of body mass (Dempster 1955, via Winter). He is 1.78 m and 75 kg, she 1.65 m and 60 kg. */
function mkBody(H, sex, mass) {
  var f = sex === 'f';
  return {
    H: H, sex: sex, mass: mass,
    foot: 0.152 * H, footW: 0.055 * H,           // foot length and breadth
    ballAt: 0.73, ankleAt: 0.21, toeLen: 0.27,   // from the heel, as fractions of foot length: ball (MTP joints), ankle; toes beyond the ball
    ankleZ: 0.039 * H, shank: 0.246 * H, thigh: 0.245 * H,
    hipHalf: (f ? 0.051 : 0.049) * H,            // half the distance between the hip joints
    hipZ: 0.53 * H, waistZ: 0.63 * H, chestZ: 0.72 * H, shZ: 0.818 * H, neckZ: 0.845 * H, headZ: 0.936 * H,
    shHalf: (f ? 0.104 : 0.11) * H,              // half the distance between the shoulder joints
    upper: 0.186 * H, fore: 0.146 * H, hand: 0.108 * H,
    m: { thigh: 0.1 * mass, shank: 0.0465 * mass, foot: 0.0145 * mass, upper: 0.028 * mass, fore: 0.016 * mass, hand: 0.006 * mass, trunk: 0.497 * mass, head: 0.081 * mass }
  };
}
var BODIES = { lead: mkBody(1.78, 'm', 75), follow: mkBody(1.65, 'f', 60) };
function legLen(b) { return b.thigh + b.shank; }

/* ── dance styles ─────────────────────────────────────────────────────────────────────────────
   s, o: her centre from his (m), in front and to his right; w: each foot's track from the body's
   centre line; stride, side: natural step lengths; clear: how high the free foot travels; collect:
   how strongly it gathers to the standing foot on the way (0 to 1); knee: the soft knee (m the hips
   sit below straight legs); rise: heel angle up on a toe step (deg); ball: on the ball (deg);
   walkYaw: hip swing at full stride (deg); list: the hip dropping over the free leg (deg);
   swayDeg: the couple's sway at full value. */
var STYLES = {
  vw:    { hold: 'ballroom', s: 0.27, o: 0.08, w: 0.08, stride: 0.36, side: 0.36, clear: 0.012, collect: 0.0, knee: 0.04, rise: 10, ball: 16, walkYaw: 2, list: 1.5, swayDeg: 2.5, holdStiff: 1.0 },
  tango: { hold: 'abrazo',   s: 0.31, o: 0.08, w: 0.075, stride: 0.42, side: 0.32, clear: 0.004, collect: 1.0, knee: 0.035, rise: 0, ball: 12, walkYaw: 4, list: 1.5, swayDeg: 0, holdStiff: 0.8 },
  polka: { hold: 'relaxed',  s: 0.33, o: 0.08, w: 0.08, stride: 0.34, side: 0.30, clear: 0.022, collect: 0.2, knee: 0.03, rise: 6, ball: 14, walkYaw: 3, list: 2, swayDeg: 0, holdStiff: 0.85 },
  cajun: { hold: 'relaxed',  s: 0.33, o: 0.08, w: 0.08, stride: 0.40, side: 0.30, clear: 0.02, collect: 0.3, knee: 0.035, rise: 0, ball: 12, walkYaw: 3, list: 2, swayDeg: 0, holdStiff: 0.85 }
};
/* weights of the step solve: hold shape vs each step's direction vs a close not travelling vs natural length */
var W_DIR = 0.23, W_CLOSE = 0.5, W_LEN = 0.1, W_ROCK = 3, W_TURN = 0.12;
var HOLD_K = 3500, HOLD_ZETA = 0.6, HEADING_TAU = 0.2;   // the frame: N/m at full stiffness, and its damping as a fraction of critical
var RHO = 0.22, SETTLE = 0;   // the weight moves onto a new foot over the first 22% of its step; the turn "between" two steps is done once it has (the body's position comes from the pendulum)
var HOP_A = 0.12, HOP_B = 0.55;   // a hop's flight, as fractions of its step

/* ── holds ────────────────────────────────────────────────────────────────────────────────────
   Where the hands go, in the chest frames (x forward, y left, z up, metres; relative to the chest point).
   joined: his left hand and her right, between them out to his left (fraction of the chests' separation
   forward); back: his right hand on her back (in her frame; blade = shoulder blade, waist = small of back);
   lean: upper body tilt (deg, + forward); head: yaw to the left and tilt back (deg). */
var HOLDS = {
  ballroom: { joined: [0.5, 0.56, 0.17], back: { blade: [-0.105, 0.055, 0.05], waist: [-0.09, 0.03, -0.21] }, herHand: 'arm',
    leanLead: -1, leanFollow: -7, sideFollow: 3, headLead: [16, 2], headFollow: [42, 8], elbowUp: 0.15, curlJoined: 55, curlBack: 6, curlArm: 25 },
  abrazo:   { joined: [0.5, 0.36, 0.06], back: { blade: [-0.10, 0.08, 0.02], waist: [-0.09, 0.05, -0.18] }, herHand: 'shoulder',
    leanLead: 3, leanFollow: 3, sideFollow: 0, headLead: [12, 0], headFollow: [-30, 2], elbowUp: -0.25, curlJoined: 45, curlBack: 10, curlArm: 30 },
  relaxed:  { joined: [0.5, 0.46, 0.03], back: { blade: [-0.105, 0.06, 0.03], waist: [-0.09, 0.035, -0.2] }, herHand: 'shoulder',
    leanLead: 0, leanFollow: -2, sideFollow: 0, headLead: [8, 0], headFollow: [15, 2], elbowUp: -0.2, curlJoined: 40, curlBack: 8, curlArm: 25 }
};

/* ── the line of dance: a rounded square run counter-clockwise ─────────────────────────────── */
var LOD = { A: 1.45, R: 0.8 };
function lodPoint(sd) {
  var A = LOD.A, Rr = LOD.R, st = 2 * (A - Rr), arc = PI * Rr / 2, per = 4 * (st + arc), u = ((sd % per) + per) % per;
  var segs = [[A, -A + Rr, PI / 2], [A - Rr, A, PI], [-A, A - Rr, -PI / 2], [-A + Rr, -A, 0]];
  var cen = [[A - Rr, A - Rr], [-A + Rr, A - Rr], [-A + Rr, -A + Rr], [A - Rr, -A + Rr]];
  for (var i = 0; i < 4; i++) {
    if (u < st) { var h = segs[i][2]; return { x: segs[i][0] + u * Math.cos(h), y: segs[i][1] + u * Math.sin(h), h: h }; }
    u -= st;
    if (u < arc) { var a0 = segs[i][2] - PI / 2, a = a0 + u / Rr; return { x: cen[i][0] + Rr * Math.cos(a), y: cen[i][1] + Rr * Math.sin(a), h: a + PI / 2 }; }
    u -= arc;
  }
  return { x: A, y: 0, h: PI / 2 };
}
function lodLength() { return 4 * (2 * (LOD.A - LOD.R) + PI * LOD.R / 2); }
var LOD_TAB = null;
function lodNearest(p) {
  if (!LOD_TAB) { LOD_TAB = []; var L = lodLength(); for (var i = 0; i < 600; i++) { var s = i * L / 600, q = lodPoint(s); LOD_TAB.push([s, q.x, q.y]); } }
  var best = 0, bd = 1e9; LOD_TAB.forEach(function (q, i) { var d = (q[1] - p[0]) * (q[1] - p[0]) + (q[2] - p[1]) * (q[2] - p[1]); if (d < bd) { bd = d; best = i; } });
  return { s: LOD_TAB[best][0], d: Math.sqrt(bd) };
}

/* ── the figure, normalised ─────────────────────────────────────────────────────────────────── */
var DEFAULT_FW = { fwd: 'HT', back: 'TH', rock: 'T', side: 'T', close: 'TH', place: 'F', rec: 'F', hop: 'B' };
function pick(obj, who, j, dflt) { return obj && obj[who] && obj[who][j] !== undefined ? obj[who][j] : dflt; }
function normalise(F, turnScale) {
  var n = F.steps.length;
  var rows = F.steps.map(function (r, j) {
    var part = function (who, foot, kind) {
      var bits = String(kind).split('+'), base = bits[0];
      return { foot: foot, kind: base, mod: bits[1] || '', fw: pick(F.fw, who, j, DEFAULT_FW[base] || 'F'), size: pick(F.size, who, j, 1), point: pick(F.point, who, j, 0) * turnScale };   // a foot turned past the body turns with the figure's amount of turn
    };
    return { t: r[0], turn: r[5] * turnScale, lead: part('lead', r[1], r[2]), follow: part('follow', r[3], r[4]) };
  });
  rows.forEach(function (r, j) { var nx = rows[(j + 1) % n], d = nx.t - r.t; if (d <= 0) d += F.cycle; r.span = d; });
  return { rows: rows, n: n, cycle: F.cycle, T: rows[n - 1].turn };
}
/* the direction a dancer's body travels on a step, in the floor frame, at heading h (null: it doesn't travel) */
function travelDir(p, h) {
  var sx = p.foot === 'R' ? 1 : -1, d;
  if (p.kind === 'fwd') d = [0, 1]; else if (p.kind === 'back' || p.kind === 'rock') d = [0, -1]; else if (p.kind === 'side') d = [sx, 0]; else return null;
  if (p.mod) {   // "back+side": back, slightly to the moving foot's side; "side+fwd": side, slightly forward
    var a = 20 * DEG, m = p.mod === 'side' ? [sx, 0] : p.mod === 'fwd' ? [0, 1] : p.mod === 'back' ? [0, -1] : null;
    if (m) { d = [d[0] * Math.cos(a) + m[0] * Math.sin(a), d[1] * Math.cos(a) + m[1] * Math.sin(a)]; var l = Math.hypot(d[0], d[1]); d = [d[0] / l, d[1] / l]; }
  }
  var f = F2(h), r = R2(h);
  return [d[0] * r[0] + d[1] * f[0], d[0] * r[1] + d[1] * f[1]];
}

/* ── one step: where the couple goes ────────────────────────────────────────────────────────── */
function recTarget(M, who, feet, p, h) {   // a recovery: the body goes back over the foot that stayed in place
  var S = M.S, b = BODIES[who], q = feet[who][p.foot], sx = p.foot === 'R' ? 1 : -1, r = R2(h), fy = F2(q.yaw), a = 0.22 * b.foot;
  return [q.x - sx * S.w * r[0] - a * fy[0], q.y - sx * S.w * r[1] - a * fy[1]];
}
/* a close: the closing foot comes to rest beside the standing foot, just touching it, turned to the new heading */
function closeLanding(M, who, feet, p, h) {
  var b = BODIES[who], sx = p.foot === 'R' ? 1 : -1, Sf = feet[who][p.foot === 'R' ? 'L' : 'R'], sy = h;
  var yaw = sy - p.point * DEG, r = R2(sy), c = 0.85 * b.footW, L = { x: Sf.x + sx * c * r[0], y: Sf.y + sx * c * r[1], yaw: yaw, shift: 0 };
  for (var it = 0; it < 60; it++) {   // just touching: 4 to 7 mm apart
    var g = capGap(footCapsule([L.x, L.y], yaw, b), footCapsule([Sf.x, Sf.y], sy, b)); if (g >= 0.004 && g <= 0.007) break;
    var mv = (0.0055 - g) * 0.7; L.x += sx * mv * r[0]; L.y += sx * mv * r[1];
  }
  return L;
}
function overTarget(M, who, L, p, h) {   // the body centre that puts this landing on its own track under it
  var S = M.S, b = BODIES[who], sx = p.foot === 'R' ? 1 : -1, r = R2(h), fy = F2(L.yaw), a = 0.22 * b.foot;
  return [L.x - sx * S.w * r[0] - a * fy[0], L.y - sx * S.w * r[1] - a * fy[1]];
}
function solveStep(M, prev, row, th, feet) {
  var S = M.S, fL = F2(th), rL = R2(th);
  var tgt = function (who, p, h) {
    if (!feet) return null;
    if (p.kind === 'rec') return recTarget(M, who, feet, p, h);
    if (p.kind === 'close') {   // feet together: the body over the middle of them, not over one track
      var cl = closeLanding(M, who, feet, p, h), sf = feet[who][p.foot === 'R' ? 'L' : 'R'], fy = F2(h), a = 0.22 * BODIES[who].foot;
      return [(cl.x + sf.x) / 2 - a * fy[0], (cl.y + sf.y) / 2 - a * fy[1]];
    }
    return null;
  };
  var tgL = tgt('lead', row.lead, th), tgF = tgt('follow', row.follow, th + PI);
  var uL = travelDir(row.lead, th), uF = travelDir(row.follow, th + PI);
  var q_ = clamp(Math.pow(row.span / M.medSpan, 0.6), 0.55, 1.35);   // a quick step covers less ground
  var nL = uL ? (row.lead.kind === 'side' ? S.side : S.stride) * row.lead.size * q_ : 0;
  var nF = uF ? (row.follow.kind === 'side' ? S.side : S.stride) * row.follow.size * 0.94 * q_ : 0;   // she is a little shorter
  var lwL = row.lead.kind === 'rock' ? W_ROCK : W_LEN, lwF = row.follow.kind === 'rock' ? W_ROCK : W_LEN;   // a rock's length is meant: the hold gives
  var oW = [S.o * rL[0] + S.s * fL[0], S.o * rL[1] + S.s * fL[1]], dO = [S.o * fL[0] - S.s * rL[0], S.o * fL[1] - S.s * rL[1]];   // her offset from him, and its change with heading
  // unknowns: the couple's centre (the bodies sit half the hold to either side of it, so a change of heading turns the
  // couple about its centre, not about one of them), the hold's flex, the free step lengths, the heading's deviation
  var iL = uL ? 4 : -1, iF = uF ? (uL ? 5 : 4) : -1, iT = 4 + (uL ? 1 : 0) + (uF ? 1 : 0), nU = iT + 1;
  var eL = nL, eF = nF, x = null, wh = S.holdStiff;
  for (var it = 0; it < 4; it++) {
    var rows = [], wL = uL ? W_DIR / Math.max(Math.abs(eL), 0.12) : W_CLOSE, wF = uF ? W_DIR / Math.max(Math.abs(eF), 0.12) : W_CLOSE;
    for (var i = 0; i < 2; i++) {
      var a = zeros(nU); a[i] = 1; a[2] = -rL[i] / 2; a[3] = -fL[i] / 2; a[iT] = -dO[i] / 2; if (uL) a[iL] = -uL[i]; rows.push([a, (tgL ? tgL[i] : prev.BL[i]) + oW[i] / 2, wL]);
      var b = zeros(nU); b[i] = 1; b[2] = rL[i] / 2; b[3] = fL[i] / 2; b[iT] = dO[i] / 2; if (uF) b[iF] = -uF[i]; rows.push([b, (tgF ? tgF[i] : prev.BF[i]) - oW[i] / 2, wF]);
    }
    rows.push([unitRow(nU, 2), 0, wh]); rows.push([unitRow(nU, 3), 0, wh]); rows.push([unitRow(nU, iT), 0, W_TURN]);
    if (uL) rows.push([unitRow(nU, iL), nL, lwL]);
    if (uF) rows.push([unitRow(nU, iF), nF, lwF]);
    x = lsq(rows, nU);
    if (uL) eL = x[iL]; if (uF) eF = x[iF];
  }
  var dth = clamp(x[iT], -0.45, 0.45), thB = th + dth, fB = F2(thB), rB = R2(thB);
  var C = [x[0], x[1]], d = [x[2], x[3]], half = [((S.o + d[0]) * rB[0] + (S.s + d[1]) * fB[0]) / 2, ((S.o + d[0]) * rB[1] + (S.s + d[1]) * fB[1]) / 2];
  var BL = [C[0] - half[0], C[1] - half[1]], BF = [C[0] + half[0], C[1] + half[1]];
  return { th: thB, thFeet: th, dth: dth, BL: BL, BF: BF, d: d, lenL: uL ? eL : 0, lenF: uF ? eF : 0, uL: uL, uF: uF, nomL: nL, nomF: nF };
}

/* a weighted foot turns with the body once the body has turned past it (it pivots on the ball); a foot that leads
   the body into the turn waits for the body to catch up. landYaw: the foot's yaw when its weight arrived, refH: the
   body's heading then, h: the body's heading now (headings are continuous, not wrapped) */
var PIVOT_TOL = 10 * DEG;   // what the hip's own rotation takes up before the foot has to pivot
function pivotYaw(landYaw, refH, h) {
  var off = landYaw - refH, rel = h - refH;
  if (rel < 0) return landYaw + Math.min(0, rel - Math.min(0, off) + PIVOT_TOL);
  if (rel > 0) return landYaw + Math.max(0, rel - Math.max(0, off) - PIVOT_TOL);
  return landYaw;
}

/* ── feet as shapes: a capsule from heel to forefoot (for "no foot lands on a foot") ──────────── */
function footCapsule(p, yaw, b) {   // p: the ball's floor position
  var L = b.foot, f = F2(yaw), r = 0.42 * b.footW;
  var heel = [p[0] - f[0] * (b.ballAt - 0.1) * L, p[1] - f[1] * (b.ballAt - 0.1) * L], toe = [p[0] + f[0] * 0.12 * L, p[1] + f[1] * 0.12 * L];
  return { a: heel, b: toe, r: r };
}
function segSegDist(p1, q1, p2, q2) {   // distance between two 2D segments
  var d = function (a, b, p) { var ex = b[0] - a[0], ey = b[1] - a[1], l2 = ex * ex + ey * ey || 1e-12, t = clamp(((p[0] - a[0]) * ex + (p[1] - a[1]) * ey) / l2, 0, 1); return Math.hypot(a[0] + ex * t - p[0], a[1] + ey * t - p[1]); };
  var cr = function (a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); };
  var c1 = cr(p1, q1, p2), c2 = cr(p1, q1, q2), c3 = cr(p2, q2, p1), c4 = cr(p2, q2, q1);
  if (c1 * c2 < 0 && c3 * c4 < 0) return 0;
  return Math.min(d(p1, q1, p2), d(p1, q1, q2), d(p2, q2, p1), d(p2, q2, q1));
}
function capGap(A, B) { return segSegDist(A.a, A.b, B.a, B.b) - A.r - B.r; }   // < 0: the feet overlap

/* where a dancer's foot lands: on its own track under the body; the ball a little ahead of the centre of mass */
function landingOf(M, who, B, h, p, hFeet) {
  var S = M.S, b = BODIES[who], sx = p.foot === 'R' ? 1 : -1, yaw = (hFeet === undefined ? h : hFeet) - p.point * DEG, r = R2(h), fy = F2(yaw), a = 0.22 * b.foot;
  return { x: B[0] + sx * S.w * r[0] + a * fy[0], y: B[1] + sx * S.w * r[1] + a * fy[1], yaw: yaw, shift: 0 };
}

/* ── the sequence of steps ───────────────────────────────────────────────────────────────────────
   simulate(): from both dancers standing still, feet together, step by step. In travel mode a steering
   term (pure pursuit of the line of dance) adds a little turn to every step, so the couple follows the
   room and takes its corners the way dancers do, by turning a little more or a little less. */
function simulate(M, K, th0, origin, steer, init) {
  var N = M.N, S = M.S, n = N.n, rows = N.rows;
  if (init) return simulateFrom(M, K, th0, init);
  var fL = F2(th0), rL = R2(th0), oW = [S.o * rL[0] + S.s * fL[0], S.o * rL[1] + S.s * fL[1]];
  var BL0 = [origin[0] - oW[0] / 2, origin[1] - oW[1] / 2];
  var prev = { th: th0, BL: BL0, BF: [BL0[0] + oW[0], BL0[1] + oW[1]], d: [0, 0] };
  var feet = {};
  ['lead', 'follow'].forEach(function (who) {
    var B = who === 'lead' ? prev.BL : prev.BF, h = who === 'lead' ? th0 : th0 + PI;
    feet[who] = { L: landingOf(M, who, B, h, { foot: 'L', point: 0 }), R: landingOf(M, who, B, h, { foot: 'R', point: 0 }) };
    ['L', 'R'].forEach(function (ft) { feet[who][ft].yawNow = feet[who][ft].yaw; feet[who][ft].refH = h; });
  });
  var out = [], steerAcc = 0, sup = { lead: 'R', follow: 'L' };
  // who stands on which foot before the first step: the foot that doesn't move first (hops keep it)
  ['lead', 'follow'].forEach(function (who) { for (var j = 0; j < n; j++) { var p = rows[j][who]; if (p.kind !== 'hop') { sup[who] = p.foot === 'L' ? 'R' : 'L'; break; } } });
  out.start = { th: th0, BL: prev.BL, BF: prev.BF, d: [0, 0], feet: JSON.parse(JSON.stringify(feet)), sup: { lead: sup.lead, follow: sup.follow } };
  return runSteps(M, out, 0, K, th0, prev, feet, sup, steer);
}
function simulateFrom(M, K, th0, init) {   // continue from a state at step init.k0 (the start of a cycle)
  var st = JSON.parse(JSON.stringify(init.state)), out = [];
  return runSteps(M, out, init.k0, init.k0 + K, th0, st.prev, st.feet, st.sup, null);
}
function runSteps(M, out, kFrom, kTo, th0, prev, feet, sup, steer) {
  var N = M.N, S = M.S, n = N.n, rows = N.rows, steerAcc = 0;
  for (var k = kFrom; k < kTo; k++) {
    var j = ((k % n) + n) % n, c = Math.floor(k / n), row = rows[j];
    if (steer) steerAcc += steer(k, out, prev);
    var th = th0 - (c * N.T + row.turn) * DEG + steerAcc;
    var s = solveStep(M, prev, row, th, feet);
    s.k = k; s.j = j; s.t = c * N.cycle + row.t; s.steer = steerAcc;
    // the foot that carries the weight into this step pivots with the body until the weight has moved on
    ['lead', 'follow'].forEach(function (who) { var q = feet[who][sup[who]]; q.yawNow = pivotYaw(q.yaw, q.refH, who === 'lead' ? s.th : s.th + PI); });
    ['lead', 'follow'].forEach(function (who) {
      var p = row[who], h = who === 'lead' ? s.th : s.th + PI, hF = who === 'lead' ? th : th + PI, B = who === 'lead' ? s.BL : s.BF;
      var rec = { foot: p.foot, kind: p.kind, fw: p.fw, part: p, land: null };
      // every foot lands under its own body. A close's "beside the standing foot" and a recovery's "back over the foot that
      // stayed" are only what drew the body there; a recovering foot that already is under the body doesn't move at all
      if (p.kind !== 'hop') {
        // a close comes to rest parallel to the standing foot (as it is now, pivoted), unless the chart turns it out
        // a close: the foot comes to rest beside the standing foot, the two parallel at the chart's heading (the standing
        // foot pivots on its ball as the other closes; the chart may turn the closing foot out). The step's solve drew
        // the body over the middle of the two; when the couple turns, the close lands where the turning body puts it
        var stand = feet[who][p.foot === 'L' ? 'R' : 'L'];
        if (p.kind === 'close') {   // under the body, half a foot's breadth to its side: touching the standing foot when the body is where the close drew it
          stand.yawNow = hF; var yC = hF - p.point * DEG, rC = R2(h), fC = F2(yC), half = 0.425 * BODIES[who].footW, aC = 0.22 * BODIES[who].foot, sxC = p.foot === 'R' ? 1 : -1;
          rec.land = { x: B[0] + sxC * half * rC[0] + aC * fC[0], y: B[1] + sxC * half * rC[1] + aC * fC[1], yaw: yC, shift: 0, closed: true };
        }
        else rec.land = landingOf(M, who, B, h, p, hF);
        sup[who] = p.foot;
        if (p.kind === 'rec') { var q0 = feet[who][p.foot]; rec.land = { x: q0.x, y: q0.y, yaw: q0.yawNow, shift: 0, stay: true }; }
        rec.land.yawNow = rec.land.yaw; rec.land.refH = h;
      }
      rec.sup = sup[who];
      s[who] = rec;
    });
    // no foot lands on a foot: move a landing sideways along that dancer's own track direction until it clears
    ['lead', 'follow'].forEach(function (who) {
      var rec = s[who]; if (!rec.land || rec.land.stay) return;
      var other = who === 'lead' ? 'follow' : 'lead', b = BODIES[who], h = who === 'lead' ? s.th : s.th + PI, r = R2(h);
      var obst = [{ p: feet[who][rec.foot === 'L' ? 'R' : 'L'], b: b, who: who, ft: rec.foot === 'L' ? 'R' : 'L' }];
      var oth = s[other];
      ['L', 'R'].forEach(function (ft) { var q = oth.land && oth.foot === ft ? oth.land : feet[other][ft]; obst.push({ p: q, b: BODIES[other], who: other, ft: ft }); });
      for (var it = 0; it < 12; it++) {
        var worst = 0, dir = 0, me = footCapsule([rec.land.x, rec.land.y], rec.land.yaw, b);
        obst.forEach(function (o) {
          var cap = footCapsule([o.p.x, o.p.y], o.p.yawNow !== undefined ? o.p.yawNow : o.p.yaw, o.b), g = capGap(me, cap) - 0.004;
          if (g < worst) { worst = g; var side = (rec.land.x - o.p.x) * r[0] + (rec.land.y - o.p.y) * r[1]; dir = side >= 0 ? 1 : -1; }
        });
        if (worst >= 0) break;
        var mv = Math.max(0.004, -worst * 0.8);
        rec.land.x += dir * mv * r[0]; rec.land.y += dir * mv * r[1]; rec.land.shift += dir * mv;
      }
    });
    ['lead', 'follow'].forEach(function (who) { var rec = s[who]; if (rec.land) feet[who][rec.foot] = rec.land; });
    s.feet = { lead: { L: feet.lead.L, R: feet.lead.R }, follow: { L: feet.follow.L, R: feet.follow.R } };
    out.push(s); prev = s;
  }
  out.end = { prev: { th: prev.th, thFeet: prev.thFeet, BL: prev.BL.slice(), BF: prev.BF.slice(), d: prev.d.slice() }, feet: JSON.parse(JSON.stringify(feet)), sup: { lead: sup.lead, follow: sup.follow } };
  return out;
}
/* a state seen from the leader (his body and heading): what one cycle must carry back onto itself */
function relOf(st) {
  var p = st.prev, th = p.th, B = p.BL, f = F2(th), r = R2(th);
  var L = function (x, y) { var dx = x - B[0], dy = y - B[1]; return [dx * r[0] + dy * r[1], dx * f[0] + dy * f[1]]; };
  var o = { dth: p.th - p.thFeet, BF: L(p.BF[0], p.BF[1]), d: p.d.slice(), feet: {}, sup: st.sup };
  ['lead', 'follow'].forEach(function (w) { o.feet[w] = {}; ['L', 'R'].forEach(function (ft) { var q = st.feet[w][ft];
    o.feet[w][ft] = { p: L(q.x, q.y), yaw: q.yaw - th, yawNow: q.yawNow - th, refH: q.refH - th, stay: !!q.stay, closed: !!q.closed }; }); });
  return o;
}
function absOf(rel, B, th) {
  var f = F2(th), r = R2(th), P = function (q) { return [B[0] + q[0] * r[0] + q[1] * f[0], B[1] + q[0] * r[1] + q[1] * f[1]]; };
  var feet = {};
  ['lead', 'follow'].forEach(function (w) { feet[w] = {}; ['L', 'R'].forEach(function (ft) { var q = rel.feet[w][ft], x = P(q.p);
    feet[w][ft] = { x: x[0], y: x[1], yaw: q.yaw + th, yawNow: q.yawNow + th, refH: q.refH + th, shift: 0, stay: q.stay, closed: q.closed }; }); });
  return { prev: { th: th, thFeet: th - rel.dth, BL: B.slice(), BF: P(rel.BF), d: rel.d.slice() }, feet: feet, sup: { lead: rel.sup.lead, follow: rel.sup.follow } };
}
function relMix(a, b, u) {   // a + u·(b − a), and how far apart they were
  var o = JSON.parse(JSON.stringify(a)), err = 0, mix = function (x, y) { err = Math.max(err, Math.abs(y - x)); return x + u * (y - x); };
  o.dth = mix(a.dth, a.dth + wrapPi(b.dth - a.dth)); o.BF = [mix(a.BF[0], b.BF[0]), mix(a.BF[1], b.BF[1])]; o.d = [mix(a.d[0], b.d[0]), mix(a.d[1], b.d[1])];
  ['lead', 'follow'].forEach(function (w) { ['L', 'R'].forEach(function (ft) { var p = a.feet[w][ft], q = b.feet[w][ft], r = o.feet[w][ft];
    r.p = [mix(p.p[0], q.p[0]), mix(p.p[1], q.p[1])];
    ['yaw', 'yawNow', 'refH'].forEach(function (k) { r[k] = mix(p[k], p[k] + wrapPi(q[k] - p[k])); }); }); });
  return { rel: o, err: err };
}
function cloneMapped(s, map, c, dt) {   // a settled step carried c cycles on by the cycle map
  var P = function (p) { return map.apply(p, c); };
  var L = function (q) { if (!q) return null; var x = P([q.x, q.y]); return { x: x[0], y: x[1], yaw: q.yaw + c * map.th, shift: q.shift }; };
  var o = { k: s.k + c * map.n, j: s.j, t: s.t + c * dt, th: s.th + c * map.th, BL: P(s.BL), BF: P(s.BF), d: s.d.slice(), lenL: s.lenL, lenF: s.lenF, nomL: s.nomL, nomF: s.nomF, steer: s.steer,
    uL: s.uL && rot2(s.uL, c * map.th), uF: s.uF && rot2(s.uF, c * map.th) };
  ['lead', 'follow'].forEach(function (who) { var r = s[who]; o[who] = { foot: r.foot, kind: r.kind, fw: r.fw, part: r.part, land: L(r.land), sup: r.sup }; });
  o.feet = { lead: { L: L(s.feet.lead.L), R: L(s.feet.lead.R) }, follow: { L: L(s.feet.follow.L), R: L(s.feet.follow.R) } };
  return o;
}
function mkMap(th, D, n) {   // p ↦ R(th)·p + D, applied c times
  var fixed = null;
  if (Math.abs(wrapPi(th)) > 1e-6) { var c = Math.cos(th), s = Math.sin(th), a = 1 - c, b = s, det = a * a + b * b; fixed = [(a * D[0] - b * D[1]) / det, (b * D[0] + a * D[1]) / det]; }
  return { th: th, D: D, n: n, fixed: fixed,
    apply: function (p, k) {
      if (!k) return [p[0], p[1]];
      if (!fixed) return [p[0] + k * D[0], p[1] + k * D[1]];
      var q = rot2([p[0] - fixed[0], p[1] - fixed[1]], k * th); return [fixed[0] + q[0], fixed[1] + q[1]];
    } };
}
function transformStep(s, ang, tr) {   // rigid placement of a whole step record
  var P = function (p) { var q = rot2(p, ang); return [q[0] + tr[0], q[1] + tr[1]]; };
  var L = function (q) { if (!q) return null; var x = P([q.x, q.y]); return { x: x[0], y: x[1], yaw: q.yaw + ang, shift: q.shift }; };
  s.th += ang; s.BL = P(s.BL); s.BF = P(s.BF); if (s.uL) s.uL = rot2(s.uL, ang); if (s.uF) s.uF = rot2(s.uF, ang);
  ['lead', 'follow'].forEach(function (who) { s[who].land = L(s[who].land); });
  s.feet = { lead: { L: L(s.feet.lead.L), R: L(s.feet.lead.R) }, follow: { L: L(s.feet.follow.L), R: L(s.feet.follow.R) } };
}

/* ── compile a figure ─────────────────────────────────────────────────────────────────────────── */
function compile(F, opts) {
  opts = opts || {};
  var style = STYLES[F.style] || STYLES.polka, S = {}, k;
  for (k in style) S[k] = style[k];
  if (F.geom) for (k in F.geom) S[k] = F.geom[k];
  var N = normalise(F, opts.turn === undefined ? 1 : +opts.turn);
  var M = { F: F, S: S, N: N, n: N.n, cycle: N.cycle, hold: HOLDS[S.hold] || HOLDS.ballroom, hand: opts.hand || 'blade',
    travel: !!opts.travel, sec: opts.secPerPulse || 0.25, bodies: BODIES };
  M.secRef = opts.secPerPulseRef || M.sec;
  var rf = F.rf ? periodicKeys(F.rf, N.cycle) : null;
  M.dip = function (t) { return S.knee + (rf ? rf(t) : 0); };
  var sw = F.sway ? periodicKeys(F.sway, N.cycle) : null;
  M.sway = function (t) { return sw ? sw(t) * S.swayDeg * DEG : 0; };
  // the longest a free foot spends in the air: a little longer than the figure's typical step
  var spans = []; for (var j = 0; j < N.n; j++) spans.push(((N.rows[(j + 1) % N.n].t - N.rows[j].t) % N.cycle + N.cycle) % N.cycle || N.cycle);
  spans.sort(function (a, b) { return a - b; });
  M.maxSwing = 1.3 * spans[Math.floor(spans.length / 2)]; M.medSpan = spans[Math.floor(spans.length / 2)];
  M._sw = {};

  // in place: from a standstill the couple falls into the figure's steady pattern; that pattern is the state one cycle
  // carries back onto itself, found by repeating the cycle and moving the start halfway to where the cycle ended
  var n = N.n, th0 = PI / 2, BURN = 6, burn = simulate(M, BURN * n, th0, [0, 0], null), st = burn.end;
  var B0 = st.prev.BL.slice(), T0 = st.prev.th, rel = relOf(st);
  for (var pass = 0; pass < 80; pass++) {
    var cyc = simulate(M, n, th0, null, null, { state: absOf(rel, B0, T0), k0: BURN * n }), mx = relMix(rel, relOf(cyc.end), 0.5);
    rel = mx.rel; if (mx.err < 2e-6) break;
  }
  var REFC = BURN + 1, sim = simulate(M, 3 * n + 1, th0, null, null, { state: absOf(rel, B0, T0), k0: BURN * n }), ref = n;
  var A = sim[ref - 1], B = sim[ref - 1 + n], th = B.th - A.th;
  var cA = [(A.BL[0] + A.BF[0]) / 2, (A.BL[1] + A.BF[1]) / 2], cB = [(B.BL[0] + B.BF[0]) / 2, (B.BL[1] + B.BF[1]) / 2], rc = rot2(cA, th);
  var map = mkMap(th, [cB[0] - rc[0], cB[1] - rc[1]], n);
  // how well the pattern has settled: cycle 4 against cycle 3 carried by the map
  var settle = 0;
  for (j = 0; j < n; j++) { var a = cloneMapped(sim[ref + j], map, 1, N.cycle), b2 = sim[ref + n + j - 0]; if (b2) settle = Math.max(settle, Math.hypot(a.BL[0] - b2.BL[0], a.BL[1] - b2.BL[1]), Math.hypot(a.BF[0] - b2.BF[0], a.BF[1] - b2.BF[1])); }
  M.settleError = settle;
  M.map = map;
  var whole = !map.fixed, prog = whole ? Math.hypot(map.D[0], map.D[1]) : 0;
  M.whole = whole; M.progress = prog;   // metres a cycle (whole turns per cycle only)
  // place it: progression up the screen; the pattern's mean (or the centre it circles) at the origin
  var refSteps = []; for (j = 0; j < n; j++) refSteps.push(sim[ref + j]);
  var ang = 0, ctr = [0, 0];
  if (whole && prog > 1e-3) ang = PI / 2 - Math.atan2(map.D[1], map.D[0]);
  else if (whole) ang = PI / 2 - th0;   // doesn't travel: the leader faces up as when the couple started
  else ang = PI / 2 - (A.th);                          // circles: the leader faces up at the start of the reference cycle
  if (!whole) ctr = rot2(map.fixed, ang);
  else { var m0 = [0, 0]; refSteps.forEach(function (s) { m0[0] += (s.BL[0] + s.BF[0]) / (2 * n); m0[1] += (s.BL[1] + s.BF[1]) / (2 * n); }); ctr = rot2(m0, ang); if (prog > 1e-3) ctr[1] += prog * 0.5; }
  var tr = [-ctr[0], -ctr[1]];
  M.place = { ang: ang, tr: tr };
  // the cycle map in placed coordinates: Q∘map∘Q⁻¹, with Q(p) = R(ang)·p + tr
  var Rtr = rot2(tr, th), map2 = mkMap(th, [rot2(map.D, ang)[0] + tr[0] - Rtr[0], rot2(map.D, ang)[1] + tr[1] - Rtr[1]], n);
  // the reference cycle, placed, with time measured from the start of the cycle
  var base = refSteps.map(function (s) { var o = cloneMapped(s, map, 0, N.cycle); transformStep(o, ang, tr); o.t -= REFC * N.cycle; o.k -= REFC * n; return o; });
  M.cmap = map2;
  if (!M.travel) {
    var win = [];
    for (var c = -2; c <= 2; c++) base.forEach(function (s) { win.push(cloneMapped(s, map2, c, N.cycle)); });
    M.seq = win; M.k0 = -2 * n; M.periodic = true; M.endless = whole && prog > 0.01;
  } else buildRoute(M, base, map2);
  buildSplines(M);
  return M;
}

/* travelling: the steady pattern's own progression laid along the line of dance and steered round it */
function buildRoute(M, base, map2) {
  var n = M.n, N = M.N;
  var prog = M.progress;
  if (!M.whole || prog < 0.05) {   // a figure that doesn't progress can't travel: dance it in place
    var win = []; for (var c = -2; c <= 2; c++) base.forEach(function (s) { win.push(cloneMapped(s, map2, c, N.cycle)); });
    M.seq = win; M.k0 = -2 * n; M.periodic = true; M.endless = false; M.cantTravel = true; return;
  }
  var start = lodPoint(0.4), th0 = PI / 2 + (base[0].th - (PI / 2 - N.rows[0].turn * DEG));   // the leader's start heading, with the progression up the line of dance
  th0 = M.place.ang + PI / 2;
  var steps = Math.ceil(240 / Math.max(0.05, prog / n)) + 4 * n;   // enough to go round the room several times
  steps = Math.min(steps, 2400);
  // pure pursuit: the pattern is rigid in the couple's own frame, so its direction of travel is the start direction
  // (up the line of dance) plus all the steering so far; each step turns toward a point a little ahead on the line
  var perStep = prog / n, look = 0.9, acc = 0;
  var steer = function (k, out, prev) {
    var cNow = [(prev.BL[0] + prev.BF[0]) / 2, (prev.BL[1] + prev.BF[1]) / 2], phi = PI / 2 + acc;
    var near = lodNearest(cNow), tgt = lodPoint(near.s + look), aim = Math.atan2(tgt.y - cNow[1], tgt.x - cNow[0]);
    var err = wrapPi(aim - phi), dth = clamp(2 * Math.sin(err) / look * perStep, -18 * DEG, 18 * DEG);
    acc += dth; return dth;
  };
  var seq = simulate(M, steps, th0, [start.x, start.y], steer);
  M.seq = seq; M.k0 = 0; M.periodic = false; M.endless = false; M.route = true; M.start = seq.start;
}

/* the couple's motion between steps: each step's settled position, and between them the rigid motion
   from one to the next (a rotation about one point), sampled and run through a smooth spline */
function buildSplines(M) {
  var S = M.S, seq = M.seq, ts = [], ch = [[], [], [], [], []];
  var push = function (t, C, th, d) { if (ts.length && t <= ts[ts.length - 1] + 1e-6) return; ts.push(t); ch[0].push(C[0]); ch[1].push(C[1]); ch[2].push(th); ch[3].push(d[0]); ch[4].push(d[1]); };
  var C = function (s) { return [(s.BL[0] + s.BF[0]) / 2, (s.BL[1] + s.BF[1]) / 2]; };
  if (M.route && seq.start) { var s0 = seq.start; push(seq[0].t - (seq[1].t - seq[0].t) * 0.6, [(s0.BL[0] + s0.BF[0]) / 2, (s0.BL[1] + s0.BF[1]) / 2], s0.th, [0, 0]); }
  for (var i = 0; i < seq.length; i++) {
    var s = seq[i], nx = seq[i + 1], tau = s.t + SETTLE * ((nx ? nx.t : s.t + 1) - s.t);
    s.tau = tau;
    if (i > 0) {   // midway between the previous settle and this one, on the rigid motion between them
      var p = seq[i - 1], A = C(p), B = C(s), dth = s.th - p.th, um = 0.5, Pm;
      if (Math.abs(dth) > 1e-4) {
        var co = Math.cos(dth), si = Math.sin(dth), a = 1 - co, b = si, det = a * a + b * b, rb = [B[0] - (co * A[0] - si * A[1]), B[1] - (si * A[0] + co * A[1])];
        var P = [(a * rb[0] - b * rb[1]) / det, (b * rb[0] + a * rb[1]) / det], q = rot2([A[0] - P[0], A[1] - P[1]], dth * um); Pm = [P[0] + q[0], P[1] + q[1]];
      } else Pm = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
      push((p.tau + tau) / 2, Pm, p.th + dth * um, [(p.d[0] + s.d[0]) / 2, (p.d[1] + s.d[1]) / 2]);
    }
    push(tau, C(s), s.th, s.d);
  }
  M.sp = ch.map(function (ys) { return new Spline(ts, ys); });
  M.spT = [ts[0], ts[ts.length - 1]];
  // the body's heading: the torso has rotational inertia and turns steadily, where the feet turn by the chart's
  // increments (a smoothing over ~0.15 s; the feet keep the chart's own headings)
  var hp_ = M.medSpan / 16, nh = Math.max(16, Math.ceil((M.spT[1] - M.spT[0]) / hp_)), th_ = [], yh = [];
  hp_ = (M.spT[1] - M.spT[0]) / nh;
  for (var q = 0; q <= nh; q++) { var tq = M.spT[0] + q * hp_; th_.push(tq); yh.push(M.sp[2].at(tq)); }
  var Uh = yh.map(function () { return 1e9; }), lamH = Math.pow(HEADING_TAU / (hp_ * M.secRef), 4);
  M.sp[2] = new Spline(th_, smoothUnder(yh, Uh, lamH));
  buildPendulum(M, false);
  buildPendulum(M, true);   // again, with each foot pressing where it really touches once the heights are known (a heel the leg had to lift)
}

/* The couple's centre of mass, as an inverted pendulum over the feet that carry it.
   A body's centre can't go where it likes: the floor pushes through the centre of pressure, gravity pulls, and so
   its horizontal motion obeys  x'' = (g / z)·(x − p),  p the centre of pressure (the linear inverted pendulum).
   For each dancer the pressure sits under the foot or feet bearing the weight (shared during a weight change); for
   the couple it is the point that puts each dancer's pressure under their own feet, given the hold (mass-weighted).
   Solved as a two-point boundary problem on a fine time grid: the centre slows as it rides up over a supporting foot
   and speeds up between feet, as in walking, and the pressure stays where the feet are. */
function buildPendulum(M, refine) {
  var seq = M.seq, S = M.S, mL = BODIES.lead.mass, mF = BODIES.follow.mass, mT = mL + mF;
  var t0 = M.spT[0], t1 = M.spT[1], per = M.medSpan / 28, n = Math.max(40, Math.ceil((t1 - t0) / per)), h = (t1 - t0) / n;
  var zc = (BODIES.lead.hipZ + 0.02 * BODIES.lead.H + BODIES.follow.hipZ + 0.02 * BODIES.follow.H) / 2 - S.knee;
  var w2 = G / zc * Math.pow(h * M.secRef, 2), ts = [], px = [], py = [], refs = { lead: { x: [], y: [] }, follow: { x: [], y: [] } };
  M._noDrag = !refine;
  var supPoint = function (who, t, i) {   // where each weighted foot presses (rolling heel → ball as its footwork goes), shared by weight
    var w = weightsAt(M, who, t, i), b = BODIES[who], out = [0, 0], sum = 0, S = null;
    if (refine) { S = legState(M, who, t); var P = [S.Pxy[0], S.Pxy[1], hipHeight(M, who, t)]; legFit(M, who, S, P, 'L'); legFit(M, who, S, P, 'R'); }
    ['L', 'R'].forEach(function (ft) {
      if (w[ft] <= 0) return;
      var c = contactPoint(b, S ? S.feet[ft] : footAt(M, who, ft, t, i)); out[0] += w[ft] * c[0]; out[1] += w[ft] * c[1]; sum += w[ft];
    });
    if (sum < 1e-6) { var cp = couple(M, t), B = who === 'lead' ? cp.BL : cp.BF; return B; }   // in the air: no pressure; ballistic, keep the body's own path
    return [out[0] / sum, out[1] / sum];
  };
  var rx0 = [], ry0 = [];
  for (var k = 0; k <= n; k++) {
    var t = t0 + k * h, i = stepIndex(M, t), th = M.sp[2].at(t), f = F2(th), r = R2(th);
    var pL = supPoint('lead', t, i), pF = supPoint('follow', t, i);
    refs.lead.x.push(pL[0]); refs.lead.y.push(pL[1]); refs.follow.x.push(pF[0]); refs.follow.y.push(pF[1]);
    ts.push(t); px.push((mL * pL[0] + mF * pF[0]) / mT); py.push((mL * pL[1] + mF * pF[1]) / mT);   // the couple presses at the mass-weighted mean
    rx0.push(S.o * r[0] + S.s * f[0]); ry0.push(S.o * r[1] + S.s * f[1]);                           // the frame's rest shape: her centre from his
  }
  // the two bodies, each an inverted pendulum over its own pressure,  m·x'' = m·κ(t)·(x − p) ± H,  κ = (g + z'')/z with
  // z its own centre's height (constant on the first pass, its real height and vertical acceleration on the second),
  // joined by the frame  H = k·(r − r0) + c·(r' − r0'),  r = x_F − x_L,  r0 the frame's rest shape turning with the couple.
  // One banded linear system per axis over the whole stretch, the ends held where each body stands over its feet.
  var mu = mL * mF / mT, kH = HOLD_K * S.holdStiff, cH = HOLD_ZETA * 2 * Math.sqrt(kH * mu), hs = h * M.secRef;
  var zOf = function (who, t) { var b = BODIES[who]; return refine ? hipHeight(M, who, M.periodic ? ((t % M.cycle) + M.cycle) % M.cycle : t) + 0.02 * b.H : b.hipZ - S.knee + 0.02 * b.H; };
  var kap = { lead: [], follow: [] };
  ['lead', 'follow'].forEach(function (who) { for (var k = 0; k <= n; k++) {
    var t = ts[k], z = zOf(who, t), zdd = 0;
    if (refine) { var e = 0.01, zm = zOf(who, t - e), zp = zOf(who, t + e); zdd = (zm - 2 * z + zp) / Math.pow(e * M.secRef, 2); }
    kap[who].push((G + zdd) / z);
  } });
  // Written for the mass centre C and her centre relative to his, r:
  //   C'' = κ̄ (C − p̄) + μ (κ_F − κ_L) r / m,            κ̄ = (m_L κ_L + m_F κ_F)/m,  p̄ the κ-weighted mean pressure
  //   r'' = κ_F (C − p_F) − κ_L (C − p_L) + κ* r − H/μ,   κ* = (κ_F m_L + κ_L m_F)/m
  // The first is a pendulum (unstable either way in time: solved over the stretch with its ends held); the second, with
  // the frame, is a damped oscillation (run forward in time from rest). They touch only through the small difference
  // of the two pendulums' κ, so a few rounds of one then the other settle them together.
  var solveAxis = function (pLa, pFa, r0a) {
    var N = n + 1, C = new Array(N), r = r0a.slice(), k, a2 = hs * hs;
    for (var round = 0; round < 4; round++) {
      var A_ = [], D = [], kb = [];
      for (k = 0; k <= n; k++) { var kl = kap.lead[k], kf = kap.follow[k], K_ = (mL * kl + mF * kf) / mT, pb = (mL * kl * pLa[k] + mF * kf * pFa[k]) / (mT * K_); kb.push(K_);
        D.push(-K_ * a2 * pb + a2 * mu * (kf - kl) * r[k] / mT); }
      // x[k-1] − (2 + κ̄ h²) x[k] + x[k+1] = D[k]: diagonally dominant, so the plain Thomas algorithm is sound
      var cc = new Float64Array(N), dd = new Float64Array(N); cc[0] = 0; dd[0] = (mL * pLa[0] + mF * pFa[0]) / mT;
      for (k = 1; k < n; k++) { var bk = -(2 + kb[k] * a2), m_ = bk - cc[k - 1]; cc[k] = 1 / m_; dd[k] = (D[k] - dd[k - 1]) / m_; }
      C[n] = (mL * pLa[n] + mF * pFa[n]) / mT; for (k = n - 1; k >= 1; k--) C[k] = dd[k] - cc[k] * C[k + 1]; C[0] = dd[0];
      // r forward in time (trapezoidal rule, stable at any step)
      var dr0 = function (k) { var a = Math.max(0, k - 1), c = Math.min(n, k + 1); return (r0a[c] - r0a[a]) / ((c - a) * hs); };
      var Fk = function (k) { var kl = kap.lead[k], kf = kap.follow[k]; return kf * (C[k] - pFa[k]) - kl * (C[k] - pLa[k]) + (kH * r0a[k] + cH * dr0(k)) / mu; };
      var Qk = function (k) { return (kap.follow[k] * mL + kap.lead[k] * mF) / mT - kH / mu; };
      var rr = r0a[0], vv = dr0(0), hh = hs / 2, a3 = cH / mu; r[0] = rr;
      for (k = 0; k < n; k++) {
        var q0 = Qk(k), q1 = Qk(k + 1), b1 = rr + hh * vv, b2 = vv + hh * (q0 * rr - a3 * vv + Fk(k) + Fk(k + 1));
        var A11 = 1, A12 = -hh, A21 = -hh * q1, A22 = 1 + hh * a3, det = A11 * A22 - A12 * A21;
        rr = (b1 * A22 - A12 * b2) / det; vv = (A11 * b2 - A21 * b1) / det; r[k + 1] = rr;
      }
    }
    return { C: C, r: r };
  };
  var sx = solveAxis(refs.lead.x, refs.follow.x, rx0), sy = solveAxis(refs.lead.y, refs.follow.y, ry0);
  var xs = sx.C, ys = sy.C, rxs = sx.r, rys = sy.r;
  M.lip = { mx: new Spline(ts, xs), my: new Spline(ts, ys), rx: new Spline(ts, rxs), ry: new Spline(ts, rys), px: new Spline(ts, px), py: new Spline(ts, py),
    ref: { lead: { x: new Spline(ts, refs.lead.x), y: new Spline(ts, refs.lead.y) }, follow: { x: new Spline(ts, refs.follow.x), y: new Spline(ts, refs.follow.y) } } };
  M._noDrag = false; M._sw = {}; M._z = {};   // swing plans and heights made with the provisional centre are made again
}
/* a banded linear system (rows: [{column: value}, rhs], lower and upper bandwidth kl, ku), Gaussian elimination with
   partial pivoting inside the band */
function bandSolve(rows, N, kl, ku) {
  var W = 3 * kl + ku + 1, off = 2 * kl, A = new Float64Array(N * W), b = new Float64Array(N), i, j, k;
  var at = function (r, c) { return r * W + (c - r + off); };   // column c of row r, kept for c in [r − 2kl, r + ku + kl]
  for (i = 0; i < N; i++) { var row = rows[i][0]; for (var c in row) A[at(i, +c)] = row[c]; b[i] = rows[i][1]; }
  for (k = 0; k < N; k++) {
    var p = k, best = Math.abs(A[at(k, k)]), last = Math.min(N - 1, k + kl);
    for (i = k + 1; i <= last; i++) { var v = Math.abs(A[at(i, k)]); if (v > best) { best = v; p = i; } }
    var cmax = Math.min(N - 1, k + ku + kl);
    if (p !== k) { for (j = k; j <= cmax; j++) { var t1 = A[at(k, j)]; A[at(k, j)] = A[at(p, j)]; A[at(p, j)] = t1; } var tb = b[k]; b[k] = b[p]; b[p] = tb; }
    var d = A[at(k, k)] || 1e-14;
    for (i = k + 1; i <= last; i++) { var f = A[at(i, k)] / d; if (!f) continue; for (j = k; j <= cmax; j++) A[at(i, j)] -= f * A[at(k, j)]; b[i] -= f * b[k]; }
  }
  var x = new Float64Array(N);
  for (i = N - 1; i >= 0; i--) { var s_ = b[i], cm = Math.min(N - 1, i + ku + kl); for (j = i + 1; j <= cm; j++) s_ -= A[at(i, j)] * x[j]; x[i] = s_ / (A[at(i, i)] || 1e-14); }
  return Array.prototype.slice.call(x);
}
function triN(Aa, Bb, Cc, D, x0, xN) {   // Thomas algorithm for A x[k-1] + B x[k] + C x[k+1] = D[k], k = 1..N-2, ends held
  var N = D.length, c = new Float64Array(N), d = new Float64Array(N), x = new Float64Array(N);
  c[0] = 0; d[0] = x0;
  for (var k = 1; k < N - 1; k++) { var m = Bb - Aa * c[k - 1]; c[k] = Cc / m; d[k] = (D[k] - Aa * d[k - 1]) / m; }
  x[N - 1] = xN; for (k = N - 2; k >= 1; k--) x[k] = d[k] - c[k] * x[k + 1]; x[0] = x0;
  return Array.prototype.slice.call(x);
}
/* where a planted foot presses: on the heel while the toes are up, mid-foot when flat, under the ball once the heel is up */
function contactX(b, al) {
  var L = b.foot, flat = -(b.ballAt - 0.45) * L, heel = -(b.ballAt - 0.16) * L, ball = 0.02 * L;
  if (al >= 0) return lerp(flat, ball, smooth(al / (4 * DEG)));
  return lerp(flat, heel, smooth(-al / (6 * DEG)));
}
function contactPoint(b, f) { var x = contactX(b, f.alpha), d = F2(f.yaw); return [f.p[0] + d[0] * x, f.p[1] + d[1] * x]; }

/* ── evaluating the dance at time t (pulses) ────────────────────────────────────────────────── */
function cycleOf(M, t) { return M.periodic ? Math.floor(t / M.cycle) : 0; }
function stepIndex(M, t) {   // index into M.seq of the last step at or before t (t already within the stored window)
  var seq = M.seq, lo = 0, hi = seq.length - 1;
  if (t < seq[0].t) return 0;
  while (lo < hi) { var m = (lo + hi + 1) >> 1; if (seq[m].t <= t) lo = m; else hi = m - 1; }
  return lo;
}
function couple(M, t, der) {   // the couple frame: centre, heading, hold flex; the two bodies' centres
  var sp = M.sp, S = M.S, th = sp[2].at(t), f = F2(th), r = R2(th), BL, BF, d;
  if (M.lip) {   // the dynamics: the mass centre and her centre relative to his
    var mL = BODIES.lead.mass, mF = BODIES.follow.mass, mT = mL + mF, cx = M.lip.mx.at(t), cy = M.lip.my.at(t), rx = M.lip.rx.at(t), ry = M.lip.ry.at(t);
    BL = [cx - mF / mT * rx, cy - mF / mT * ry]; BF = [cx + mL / mT * rx, cy + mL / mT * ry];
    d = [rx * r[0] + ry * r[1] - S.o, rx * f[0] + ry * f[1] - S.s];
  } else {   // the plan, before the dynamics are solved
    var dr = sp[3].at(t), df = sp[4].at(t), Cx = sp[0].at(t), Cy = sp[1].at(t), ox = (S.o + dr) / 2, oy = (S.s + df) / 2, half = [ox * r[0] + oy * f[0], ox * r[1] + oy * f[1]];
    BL = [Cx - half[0], Cy - half[1]]; BF = [Cx + half[0], Cy + half[1]]; d = [dr, df];
  }
  return { C: [(BL[0] + BF[0]) / 2, (BL[1] + BF[1]) / 2], th: th, d: d, BL: BL, BF: BF, thDot: sp[2].at(t, 1), thDD: sp[2].at(t, 2) };
}
function landBefore(M, who, ft, i) { for (var j = i; j >= 0; j--) { var r = M.seq[j][who]; if (r.land && r.foot === ft) return j; } return -1; }
function landAfter(M, who, ft, i) { for (var j = i; j < M.seq.length; j++) { var r = M.seq[j][who]; if (r.land && r.foot === ft) return j; } return -1; }
function supBefore(M, who, i) { return i > 0 ? M.seq[i - 1][who].sup : (M.seq.start ? M.seq.start.sup[who] : M.seq[0][who].sup); }
function span(M, i) { var s = M.seq[i], nx = M.seq[i + 1]; return nx ? nx.t - s.t : 1; }

function weightsAt(M, who, t, i) {   // share of the body's weight on each foot (0..1)
  var s = M.seq[i], r = s[who], w = { L: 0, R: 0 }, sp_ = span(M, i);
  if (r.land) {
    var from = supBefore(M, who, i), u = smooth((t - s.t) / (RHO * sp_));
    if (from === r.foot) w[r.foot] = 1; else { w[r.foot] = u; w[from] = 1 - u; }
  } else if (r.kind === 'hop') {
    var q = (t - s.t) / sp_, air = q > HOP_A && q < HOP_B ? 1 : 0, ramp = smooth((q - HOP_A + 0.06) / 0.06) * (1 - smooth((q - HOP_B) / 0.06));
    w[r.sup] = 1 - ramp; if (air && ramp > 0.999) w[r.sup] = 0;
  } else w[r.sup] = 1;
  return w;
}
function loadShare(M, who, t, i) {   // how much each foot holds the body, relaxing over most of a step (the body's mass and joints spread it)
  var s = M.seq[i], r = s[who], w = { L: 0, R: 0 }, sp_ = span(M, i);
  if (r.land) { var from = supBefore(M, who, i), u = 0.5 - 0.5 * Math.cos(PI * clamp01((t - s.t) / (0.6 * sp_)));
    if (from === r.foot) w[r.foot] = 1; else { w[r.foot] = u; w[from] = 1 - u; } }
  else w[r.sup] = 1;
  return w;
}
function swayShare(M, who, t, i) {   // −1 (over the left foot) … +1 (over the right), moving smoothly across each step
  var s = M.seq[i], r = s[who], from = supBefore(M, who, i), to = r.sup, sp_ = span(M, i);
  var a = from === 'R' ? 1 : -1, b = to === 'R' ? 1 : -1, u = 0.5 - 0.5 * Math.cos(PI * clamp01((t - s.t) / (0.85 * sp_)));
  return lerp(a, b, u);
}
function plantedAt(M, who, ft, t, i) {   // where a foot stands at t, or null if it is in the air (never plans a swing)
  var W = swingWindow(M, who, ft, i); if (!W) return null;
  if (t >= W.tLift) return null;
  var A = M.seq[W.a][who].land;
  return { x: A.x, y: A.y, yaw: plantedYawAt(M, who, W, t) };   // as it stands, pivoted
}
function realBefore(M, who, ft, i) { for (var j = i; j >= 0; j--) { var r = M.seq[j][who]; if (r.land && r.foot === ft && !r.land.stay) return j; } return -1; }
function realAfter(M, who, ft, i) { for (var j = i; j < M.seq.length; j++) { var r = M.seq[j][who]; if (r.land && r.foot === ft && !r.land.stay) return j; } return -1; }
function swingWindow(M, who, ft, i) {
  // a foot that takes the weight back where it stands (a recovery) never leaves the floor: its window runs from where it
  // really landed to where it really lands next, and it lifts only after the last time the other foot takes the weight
  var a = realBefore(M, who, ft, i), b = realAfter(M, who, ft, i + 1);
  if (a < 0 || b < 0) return null;
  var u = -1; for (var j = b - 1; j > a; j--) { var r = M.seq[j][who]; if (r.land && r.foot !== ft) { u = j; break; } }
  var tLand = M.seq[b].t;
  if (u < 0) return { a: a, b: b, tLift: tLand, tLand: tLand, tUn: tLand, tFreeze: tLand };
  // the heel peels up (or the toes, before a step back) while the weight moves onto the other foot; the foot lifts a
  // moment after it is free
  var tU = M.seq[u].t, tUn = tU + RHO * span(M, u), tLift = Math.max(tUn + 0.08 * span(M, u), tLand - M.maxSwing);
  var tRel = Math.max(M.seq[a].t + RHO * span(M, a), tU);   // the footwork's own release starts as the weight leaves (the leg's reach peels a heel earlier if it must)
  return { a: a, b: b, u: u, tLift: tLift, tLand: tLand, tUn: tUn, tRel: tRel, tFreeze: tU };
}
/* a planted foot's yaw: it turns with the body once the body has turned past it (beyond what the hip takes up), and
   when the other foot closes to it, it pivots on its ball to stand parallel with the closing foot at the chart's
   heading by the time that foot arrives; once the other foot has the weight, it stays as it is */
function plantedYawAt(M, who, W, tt) {
  var seq = M.seq, A = seq[W.a][who].land, tA = seq[W.a].t;
  if (tt <= tA) return A.yaw;
  var tq = Math.min(tt, W.tFreeze), y = pivotYaw(A.yaw, bodyHeading(M, who, tA), bodyHeading(M, who, tq));
  if (W.u !== undefined && W.u >= 0) {
    var cr = seq[W.u][who];
    if (cr.land && cr.kind === 'close') {
      var tgt = cr.land.yaw + cr.part.point * DEG, tS = Math.max(tA, W.tFreeze - 0.7 * span(M, Math.max(0, W.u - 1)));
      y = lerp(y, y + wrapPi(tgt - y), smooth((tq - tS) / Math.max(1e-6, W.tFreeze - tS)));
    }
  }
  return y;
}
/* the heel's angle on a planted foot, by its footwork (degrees: + heel up, − toes up) */
function stanceAngle(M, fw, s) {
  var R = M.S.rise, R2_ = Math.max(R, 9);
  switch (fw) {
    case 'HT': return s < 0.32 ? -12 * (1 - smooth(s / 0.32)) : R * smooth((s - 0.62) / 0.38);
    case 'T': return Math.max(R, 7) * (0.7 + 0.3 * smooth(s / 0.3));
    case 'TH': return R2_ * (1 - smooth((s - 0.12) / 0.5));
    case 'B': return M.S.ball;
    default: return 0;
  }
}
function landingAngle(M, fw) { return fw === 'HT' ? -12 : fw === 'T' ? Math.max(M.S.rise, 7) * 0.7 : fw === 'TH' ? Math.max(M.S.rise, 9) : fw === 'B' ? M.S.ball : 0; }

function bodyHeading(M, who, t) { var th = M.sp[2].at(t); return who === 'lead' ? th : th + PI; }

/* the free foot's flight. A swinging leg hangs from the hips, so the foot is carried with the body as it turns and
   travels, and moves relative to the body from where it left the floor to where it will land. The path is planned in
   the body's own frame: a quintic from lift to landing whose floor velocity and acceleration are zero at both ends
   (the foot leaves the floor at rest and arrives at rest), bowed sideways only as far as it must be to pass the
   standing foot (as closely as the dance gathers: in tango the feet brush) and the partner's feet. Checked against
   whole feet (capsules) as they are at each moment of the flight, not against points. */
function bodyAt(M, who, t) { var cp = couple(M, t); return { c: who === 'lead' ? cp.BL : cp.BF, h: who === 'lead' ? cp.th : cp.th + PI }; }
function bodyKin(M, who, t) {   // body centre and heading with their first two derivatives (per pulse)
  var e = 0.004, a = bodyAt(M, who, t - e), b = bodyAt(M, who, t), c = bodyAt(M, who, t + e);
  return { c: b.c, h: b.h, v: [(c.c[0] - a.c[0]) / (2 * e), (c.c[1] - a.c[1]) / (2 * e)], a: [(c.c[0] - 2 * b.c[0] + a.c[0]) / (e * e), (c.c[1] - 2 * b.c[1] + a.c[1]) / (e * e)],
    w: (c.h - a.h) / (2 * e), al: (c.h - 2 * b.h + a.h) / (e * e) };
}
function restInBody(K, p, pv, pa) {   // a point on the floor (moving at pv, pa, or at rest), seen from the moving body: position, velocity, acceleration
  pv = pv || [0, 0]; pa = pa || [0, 0];
  var q = rot2([p[0] - K.c[0], p[1] - K.c[1]], -K.h), v = rot2([pv[0] - K.v[0], pv[1] - K.v[1]], -K.h), a = rot2([pa[0] - K.a[0], pa[1] - K.a[1]], -K.h), Jq = [-q[1], q[0]];
  var dq = [v[0] - K.w * Jq[0], v[1] - K.w * Jq[1]], Jd = [-dq[1], dq[0]];
  return { q: q, dq: dq, ddq: [a[0] - 2 * K.w * Jd[0] - K.al * Jq[0] + K.w * K.w * q[0], a[1] - 2 * K.w * Jd[1] - K.al * Jq[1] + K.w * K.w * q[1]] };
}
function quintic(s, p0, v0, a0, p1, v1, a1, T) {   // Hermite: position, velocity, acceleration at both ends; s in [0, 1] over a duration T
  var s2 = s * s, s3 = s2 * s, s4 = s3 * s, s5 = s4 * s;
  return (1 - 10 * s3 + 15 * s4 - 6 * s5) * p0 + (s - 6 * s3 + 8 * s4 - 3 * s5) * T * v0 + (0.5 * s2 - 1.5 * s3 + 1.5 * s4 - 0.5 * s5) * T * T * a0 +
    (0.5 * s3 - s4 + 0.5 * s5) * T * T * a1 + (-4 * s3 + 7 * s4 - 3 * s5) * T * v1 + (10 * s3 - 15 * s4 + 6 * s5) * p1;
}
function bump(s) { var q = s * (1 - s); return 64 * q * q * q; }   // 0 at both ends with its first two derivatives; 1 mid-flight
function planSwing(M, who, ft, A, Bp, yawA, yawB, standAt, movers) {
  var b = BODIES[who], t0 = A.t, t1 = Bp.t, T = Math.max(1e-6, t1 - t0), K0 = bodyKin(M, who, t0), K1 = bodyKin(M, who, t1);
  var e0 = restInBody(K0, [A.x, A.y], A.v, A.a), e1 = restInBody(K1, [Bp.x, Bp.y]);   // it leaves the floor as it was moving there (at rest, or sliding after the body); it lands at rest
  var r0 = yawA - K0.h, r1 = r0 + wrapPi((yawB - K1.h) - r0);
  var P = { t0: t0, t1: t1, bulge: [0, 0] };
  P.s = function (t) { return clamp01((t - t0) / T); };
  P.q = function (t) { var s_ = P.s(t), k = bump(s_);
    return [quintic(s_, e0.q[0], e0.dq[0], e0.ddq[0], e1.q[0], e1.dq[0], e1.ddq[0], T) + P.bulge[0] * k, quintic(s_, e0.q[1], e0.dq[1], e0.ddq[1], e1.q[1], e1.dq[1], e1.ddq[1], T) + P.bulge[1] * k]; };
  P.yaw = function (t) { if (t <= t0) return yawA; if (t >= t1) return r1 + K1.h; return bodyAt(M, who, t).h + quintic(P.s(t), r0, -K0.w, -K0.al, r1, -K1.w, -K1.al, T); };
  var sx = ft === 'L' ? 1 : -1, ca = (b.ballAt - b.ankleAt) * b.foot, Lr = legLen(b) * REACH;   // ca: ankle to ball
  P.at = function (t) {
    if (t <= t0) return [A.x, A.y]; if (t >= t1) return [Bp.x, Bp.y];
    var B_ = bodyAt(M, who, t), q = P.q(t), hp = [0, sx * b.hipHalf], ry = P.yaw(t) - B_.h, ex = ca * C45 * Math.cos(ry), ey = ca * C45 * Math.sin(ry);
    // the leg hangs from the hip: the ankle stays within the leg's reach with the heel up 45° (as a foot letting go
    // may be), a smooth limit that leaves the ends alone; the heel then rises as far as it must
    var an = [q[0] - ex, q[1] - ey], dz = hipHeight(M, who, t) - (ca * C45 + b.ankleZ * C45), rho = Math.sqrt(Math.max(1e-6, Lr * Lr - dz * dz));
    var dx = an[0] - hp[0], dy = an[1] - hp[1], dd = Math.hypot(dx, dy), x = dd / rho, x0 = 0.9;
    if (x > x0) { var sat = x0 + (1 - x0) * Math.tanh((x - x0) / (1 - x0)), k = lerp(1, sat / x, smooth(Math.min(P.s(t), 1 - P.s(t)) / 0.08)); q = [hp[0] + dx * k + ex, hp[1] + dy * k + ey]; }
    var w = rot2(q, B_.h); return [B_.c[0] + w[0], B_.c[1] + w[1]];
  };
  var cap = function (t) { return footCapsule(P.at(t), P.yaw(t), b); };
  var obs = [{ own: true, at: function (t) { return standAt(t); }, b: b }].concat(movers);
  var gap = function (t, o) { var q = o.at(t); return q ? capGap(cap(t), footCapsule([q.x, q.y], q.yaw, o.b)) : 1; };
  // how close each may come: 6 mm, relaxed toward an end that is itself a touching landing (as a close is)
  var need = obs.map(function (o) {
    var qa = o.at(t0), qb = o.at(t1), gA = qa ? capGap(footCapsule([A.x, A.y], yawA, b), footCapsule([qa.x, qa.y], qa.yaw, o.b)) : 1, gB = qb ? capGap(footCapsule([Bp.x, Bp.y], yawB, b), footCapsule([qb.x, qb.y], qb.yaw, o.b)) : 1;
    return function (s_) { return Math.min(0.006, lerp(Math.min(0.006, gA), Math.min(0.006, gB), s_) - 0.0005); }; });
  var tAt = function (s_) { return t0 + T * s_; }, NS = 24;
  var away = function (s_, o) {   // body-frame direction from the obstacle to the foot at s
    var t = tAt(s_), q = o.at(t), B_ = bodyAt(M, who, t), me = P.at(t), d = rot2([me[0] - q.x, me[1] - q.y], -B_.h), l = Math.hypot(d[0], d[1]);
    if (l < 1e-4) { var qq = P.q(t); d = [-qq[1], qq[0]]; l = Math.hypot(d[0], d[1]) || 1; }
    return [d[0] / l, d[1] / l];
  };
  // gather toward the standing foot where the path passes it
  var gather = M.S.collect;
  if (gather > 0) {
    var best = 1e9, bs = 0.5;
    for (var q = 3; q < NS - 2; q++) { var s1 = q / NS, g1 = gap(tAt(s1), obs[0]); if (g1 < best) { best = g1; bs = s1; } }
    if (best > 0.01 && best < 0.3) { var want = lerp(best, 0.008, gather), dv = away(bs, obs[0]), k1 = bump(bs) || 1e-3;
      P.bulge = [P.bulge[0] - dv[0] * (best - want) / k1, P.bulge[1] - dv[1] * (best - want) / k1]; }
  }
  // then clear everything by what it needs
  for (var it = 0; it < 24; it++) {
    var worst = 0, ws = 0, wo = null;
    for (q = 1; q < NS; q++) { var s2 = q / NS; obs.forEach(function (o, oi) { var g2 = gap(tAt(s2), o) - need[oi](s2); if (g2 < worst) { worst = g2; ws = s2; wo = o; } }); }
    if (!wo) break;
    var dv2 = away(ws, wo), k2 = Math.max(0.15, bump(ws)), push = (-worst + 0.002) / k2;
    P.bulge = [P.bulge[0] + dv2[0] * push, P.bulge[1] + dv2[1] * push];
    var bl = Math.hypot(P.bulge[0], P.bulge[1]), cap_ = 0.3;
    if (bl > cap_) { P.bulge = [P.bulge[0] / bl * cap_, P.bulge[1] / bl * cap_]; }
  }
  return P;
}

/* a foot at time t: { p: ball [x,y,z], yaw, alpha (heel angle, rad), toe (toe bend, rad), planted, w } */
function footAt(M, who, ft, t, i) {
  var W = swingWindow(M, who, ft, i), seq = M.seq;
  if (!W) { var r0 = seq[i].feet[who][ft]; return { p: [r0.x, r0.y, 0], yaw: r0.yaw, alpha: 0, toe: 0, planted: true }; }
  var A = seq[W.a][who].land, Bl = seq[W.b][who].land, fwA = seq[W.a][who].fw, fwB = seq[W.b][who].fw;
  var plantedYaw = function (tt) { return plantedYawAt(M, who, W, tt); };
  var hopZ = 0, rr = seq[i][who];
  if (rr.kind === 'hop' && rr.sup === ft) { var q = (t - seq[i].t) / span(M, i); if (q > HOP_A && q < HOP_B) hopZ = M.hopH * Math.sin(PI * (q - HOP_A) / (HOP_B - HOP_A)); }
  if (t < W.tLift) {   // planted
    var sA = (t - seq[W.a].t) / span(M, W.a), al = stanceAngle(M, fwA, sA);
    var dg = null;   // (a foot letting go slides, if it must, where the body really is: legFit)
    if (W.tRel !== undefined && t > W.tRel && W.tLift > W.tRel) {   // releasing: heel rises before a foot moves forward or sideways; toes lift before it moves back
      var hb = bodyHeading(M, who, W.tLift), fwd = (Bl.x - A.x) * Math.cos(hb) + (Bl.y - A.y) * Math.sin(hb), rel = smooth((t - W.tRel) / (W.tLift - W.tRel));   // which way it will go: decided once, as it lifts
      al = lerp(al, fwd < -0.06 ? -5 : 24, rel);
    }
    var aR = al * DEG;
    return { p: [dg ? dg[0] : A.x, dg ? dg[1] : A.y, hopZ], yaw: plantedYaw(t), alpha: aR, toe: hopZ > 0 ? 0 : Math.max(0, aR), planted: hopZ <= 0, phase: 'stance', landT: seq[W.a].t, fw: fwA, drag: dg ? dg[2] : 0 };
  }
  // in the air
  var u = (t - W.tLift) / Math.max(1e-6, W.tLand - W.tLift);
  var P = swingOf(M, who, ft, W);
  var xy = P.at(t), yaw = P.yaw(t);
  var a0 = 24 * DEG, a1 = landingAngle(M, fwB) * DEG;
  var hb2 = bodyHeading(M, who, W.tLift); if ((Bl.x - P.A.x) * Math.cos(hb2) + (Bl.y - P.A.y) * Math.sin(hb2) < -0.06) a0 = -5 * DEG;
  var alpha = lerp(a0, a1, smooth(u)), toe = Math.max(0, a0) * (1 - smooth(u / 0.3)) + Math.max(0, a1) * smooth((u - 0.7) / 0.3);
  var b = BODIES[who], toeL = b.toeLen * b.foot, drop = Math.max(0, toeL * Math.sin(Math.max(0, alpha - toe)));
  var z = Math.max(M.S.clear * Math.pow(Math.sin(PI * u), 0.8), drop + 0.0015 * Math.sin(PI * u));
  return { p: [xy[0], xy[1], z], yaw: yaw, alpha: alpha, toe: toe, planted: false, phase: 'swing', u: u, landT: W.tLand, fw: fwB };
}
/* the flight plan of a foot for one swing window (cached) */
function swingOf(M, who, ft, W) {
  var key = who + ft + W.b, P = M._sw[key];
  if (P) return P;
  var seq = M.seq, other = ft === 'L' ? 'R' : 'L', partner = who === 'lead' ? 'follow' : 'lead';
  var A = seq[W.a][who].land, Bl = seq[W.b][who].land;
  var A0 = null, Av = null, Aa = null;
  if (!M._noDrag) {   // where it really is as it lifts, and how it is moving if it has been sliding
    var dl = 0.01, s0 = slideAt(M, who, ft, W.tLift - 1e-7), s1 = slideAt(M, who, ft, W.tLift - dl), s2 = slideAt(M, who, ft, W.tLift - 2 * dl);
    A0 = s0; Av = [(s0[0] - s1[0]) / dl, (s0[1] - s1[1]) / dl]; Aa = [(s0[0] - 2 * s1[0] + s2[0]) / (dl * dl), (s0[1] - 2 * s1[1] + s2[1]) / (dl * dl)];
    if (Math.hypot(Av[0], Av[1]) < 1e-6) { Av = null; Aa = null; }
  }
  var yawA = plantedYawAt(M, who, W, W.tLift);
  var start = { x: A0 ? A0[0] : A.x, y: A0 ? A0[1] : A.y, t: W.tLift, v: Av, a: Aa };
  // the standing foot as it swivels while this foot swings
  var standAt = function (tt) { var f = footAt(M, who, other, tt, stepIndex(M, tt)); return f.planted ? { x: f.p[0], y: f.p[1], yaw: f.yaw } : null; };
  // the partner's feet where they are at each moment: she keeps clear of his feet, moving or planted; he keeps clear
  // of hers while they are on the floor (when hers are moving, she is the one who keeps clear)
  var movers = ['L', 'R'].map(function (f2) { return { b: BODIES[partner], at: function (tt) {
    var ii = stepIndex(M, tt);
    if (who === 'follow') { var f = footAt(M, 'lead', f2, tt, ii); return f.p[2] < 0.06 ? { x: f.p[0], y: f.p[1], yaw: f.yaw } : null; }
    return plantedAt(M, partner, f2, tt, ii);
  } }; });
  P = planSwing(M, who, ft, start, { x: Bl.x, y: Bl.y, t: W.tLand }, yawA, Bl.yaw, standAt, movers);
  P.A = start;
  M._sw[key] = P;
  return P;
}
/* the path a foot will take to its next landing, sampled on the floor from time t (for the floor marks) */
function pathAhead(M, t, who, ft, count) {
  var c = M.periodic ? Math.floor(t / M.cycle) : 0, t0 = M.periodic ? t - c * M.cycle : clamp(t, M.spT[0], M.spT[1]), i = stepIndex(M, t0);
  var W = swingWindow(M, who, ft, i); if (!W) return [];
  var P = swingOf(M, who, ft, W), ts = Math.max(t0, W.tLift), out = [], n = count || 24;
  for (var k = 0; k <= n; k++) { var tt = ts + (W.tLand - ts) * k / n, p = P.at(tt); if (M.periodic) p = M.cmap.apply(p, c); out.push([p[0], p[1]]); }
  return out;
}
/* foot geometry from a foot state: heel, ankle, ball, toe tip (3D) */
function footPoints(b, f) {
  var L = b.foot, fx = Math.cos(f.yaw), fy = Math.sin(f.yaw), ball = f.p, ca = Math.cos(f.alpha), sa = Math.sin(f.alpha);
  var dir = [fx, fy, 0], up = [0, 0, 1];
  var rear = function (x, z) {   // a point on the rear foot, x along the foot from the ball (−), z up; heel up rotates about the ball
    if (f.alpha >= 0) return [ball[0] + fx * (x * ca + z * sa), ball[1] + fy * (x * ca + z * sa), ball[2] - x * sa + z * ca];
    var hx = -b.ballAt * L, cb = Math.cos(-f.alpha), sb = Math.sin(-f.alpha), rx = x - hx, X = hx + rx * cb - z * sb, Z = rx * sb + z * cb;   // toes up: about the heel
    return [ball[0] + fx * X, ball[1] + fy * X, ball[2] + Z];
  };
  var heel = rear(-b.ballAt * L, 0), ankle = rear(-(b.ballAt - b.ankleAt) * L, b.ankleZ), ballP = rear(0, 0);
  var ta = f.alpha - f.toe, ct = Math.cos(ta), st = Math.sin(ta), tl = b.toeLen * L * 0.92;
  var toe = [ballP[0] + fx * tl * ct, ballP[1] + fy * tl * ct, ballP[2] - tl * st];
  return { heel: heel, ankle: ankle, ball: ballP, toe: toe, dir: dir, up: up };
}
function ankleLift(b, f) { var fp = footPoints(b, { p: [0, 0, 0], yaw: 0, alpha: f.alpha, toe: f.toe }); return fp.ankle[2] - b.ankleZ; }

function segDist3(p1, q1, p2, q2) {   // closest distance between two 3D segments
  var d1 = sub3(q1, p1), d2 = sub3(q2, p2), r = sub3(p1, p2), a = dot3(d1, d1), e = dot3(d2, d2), f = dot3(d2, r), c = dot3(d1, r), bb = dot3(d1, d2), den = a * e - bb * bb, s_, t_;
  s_ = den > 1e-12 ? clamp((bb * f - c * e) / den, 0, 1) : 0;
  t_ = e > 1e-12 ? (bb * s_ + f) / e : 0;
  if (t_ < 0) { t_ = 0; s_ = a > 1e-12 ? clamp(-c / a, 0, 1) : 0; } else if (t_ > 1) { t_ = 1; s_ = a > 1e-12 ? clamp((bb - c) / a, 0, 1) : 0; }
  return len3(sub3(add3(p1, sc3(d1, s_)), add3(p2, sc3(d2, t_))));
}
/* two-bone IK: the middle joint between A and C with segment lengths la, lb, bending toward pole */
function ik(A, C, la, lb, pole) {
  var e = sub3(C, A), L = len3(e), reach = la + lb;
  var over = Math.max(0, L - reach * 0.9995); if (L > reach * 0.9995) L = reach * 0.9995;
  e = norm3(e);
  var x = (la * la - lb * lb + L * L) / (2 * L), h = Math.sqrt(Math.max(0, la * la - x * x));
  var pd = dot3(pole, e), p = norm3(sub3(pole, sc3(e, pd)));
  return { mid: add3(add3(A, sc3(e, x)), sc3(p, h)), end: add3(A, sc3(e, L)), over: over };
}

/* rotation helpers for the body frames: yaw about z, then pitch (forward lean) about the left axis, then roll */
function bodyFrame(yaw, pitch, roll) {
  var f = [Math.cos(yaw), Math.sin(yaw), 0], l = [-Math.sin(yaw), Math.cos(yaw), 0], u = [0, 0, 1];
  // pitch: rotate f and u about l (forward lean tips u toward f)
  var cp = Math.cos(pitch), sp = Math.sin(pitch);
  var f1 = add3(sc3(f, cp), sc3(u, -sp)), u1 = add3(sc3(u, cp), sc3(f, sp));
  // roll: rotate l and u about f1 (positive: the body tilts to its right, i.e. the left side rises)
  var cr = Math.cos(roll), sr = Math.sin(roll);
  var l2 = add3(sc3(l, cr), sc3(u1, sr)), u2 = add3(sc3(u1, cr), sc3(l, -sr));
  return { f: f1, l: l2, u: u2 };
}

/* ── the kinematic state of both dancers at t ───────────────────────────────────────────────────
   legState: everything that doesn't depend on how high the hips are. The hips' height is then the smoothest curve
   that follows what the dance asks for (its rise and fall, a weighted heel's lift, a hop) while never asking a leg
   that carries weight for more than it can reach, even up on the ball of the foot: one solve over the whole figure
   (a penalised least-squares fit under the reach of the weighted legs), because a body is a mass and its centre can't
   follow a corner; it lowers ahead of a long step instead. Then each planted heel rises exactly as far as the leg
   needs it to (a trailing foot peels off the floor because the body has moved on, not on a schedule). */
var REACH = 0.99, C45 = Math.SQRT1_2, MAX_RISE = 20 * DEG, HEIGHT_TAU = 0.1;   // the most a weighted foot rises on its ball to keep the leg's reach (beyond is a relevé the chart would ask for)
function legState(M, who, t, light) {
  var cp = couple(M, t), i = stepIndex(M, t), b = BODIES[who], h = who === 'lead' ? cp.th : cp.th + PI, B = who === 'lead' ? cp.BL : cp.BF;
  var foot = function (ft) {
    if (light) { var W = swingWindow(M, who, ft, i); if (W && t >= W.tLift && t < W.tLand) { var q = M.seq[W.b][who].land; return { p: [q.x, q.y, 0.01], yaw: q.yaw, alpha: 0, toe: 0, planted: false }; } }
    return footAt(M, who, ft, t, i);
  };
  var fw = F2(h), w = weightsAt(M, who, t, i), feet = { L: foot('L'), R: foot('R') };
  var fp = { L: footPoints(b, feet.L), R: footPoints(b, feet.R) };
  var ss = swayShare(M, who, t, i), Pxy = [B[0], B[1]];   // (the lateral sway over the supporting foot comes from the pendulum)
  var dR = (feet.R.p[0] - Pxy[0]) * fw[0] + (feet.R.p[1] - Pxy[1]) * fw[1], dL = (feet.L.p[0] - Pxy[0]) * fw[0] + (feet.L.p[1] - Pxy[1]) * fw[1];
  var pyaw = h + M.S.walkYaw * DEG * clamp((dR - dL) / Math.max(0.2, M.S.stride), -1, 1) * 0.5;   // the hips swing a little with the legs
  var csway = M.sway(t) * (who === 'lead' ? 1 : -1);   // the couple tilts as one: his right is her left
  var proll = -M.S.list * DEG * ss + csway * 0.5;      // the hip over the free leg drops a little
  var pf = bodyFrame(pyaw, 4 * DEG, proll);
  var hipL = [Pxy[0] + pf.l[0] * b.hipHalf, Pxy[1] + pf.l[1] * b.hipHalf], hipR = [Pxy[0] - pf.l[0] * b.hipHalf, Pxy[1] - pf.l[1] * b.hipHalf];
  var lift = w.L * ankleLift(b, feet.L) + w.R * ankleLift(b, feet.R), hop = 0, rr = M.seq[i][who];
  if (rr.kind === 'hop') { var q = (t - M.seq[i].t) / span(M, i); hop = M.hopH * Math.sin(PI * clamp((q - HOP_A + 0.03) / (HOP_B - HOP_A + 0.06), 0, 1)); }
  var target = b.hipZ - M.dip(t) + lift + hop, cap = 9;
  ['L', 'R'].forEach(function (ft) {   // the highest the hips can be with this weighted leg straight, its heel up to MAX_RISE if need be
    var f = feet[ft]; if (!f.planted || (rr.sup !== ft && w[ft] < 0.45)) return;   // the foot taking the weight (from the moment it lands) and any still carrying most of it; a foot letting go can slide
    var al = f.alpha + Math.max(0, MAX_RISE - f.alpha) * smooth((f.alpha + 5 * DEG) / (5 * DEG)), an = footPoints(b, { p: f.p, yaw: f.yaw, alpha: al, toe: Math.max(0, al) }).ankle;
    var hp = ft === 'L' ? hipL : hipR, dxy = Math.hypot(an[0] - hp[0], an[1] - hp[1]), L = legLen(b) * REACH;
    cap = Math.min(cap, an[2] + Math.sqrt(Math.max(0, L * L - dxy * dxy)) - pf.l[2] * (ft === 'L' ? b.hipHalf : -b.hipHalf));
  });
  return { cp: cp, i: i, b: b, h: h, B: B, w: w, feet: feet, fp: fp, Pxy: Pxy, pf: pf, hipL: hipL, hipR: hipR, csway: csway, target: target, cap: cap };
}
/* the smoothest z near y with z ≤ U: minimise Σ W(z − y)² + λ Σ (second difference of z)², pinning points that would
   rise above U (a banded solve, repeated until nothing does) */
function smoothUnder(y, U, lam) {
  var n = y.length, W = new Float64Array(n), Y = new Float64Array(n), z = null, k;
  for (k = 0; k < n; k++) { W[k] = 1; Y[k] = Math.min(y[k], U[k]); }
  for (var it = 0; it < 40; it++) {
    var a0 = new Float64Array(n), a1 = new Float64Array(n), a2 = new Float64Array(n), r = new Float64Array(n);
    for (k = 0; k < n; k++) { a0[k] = W[k]; r[k] = W[k] * Y[k]; }
    for (k = 1; k < n - 1; k++) {   // λ·DᵀD from the rows (1, −2, 1) at k−1, k, k+1
      a0[k - 1] += lam; a0[k] += 4 * lam; a0[k + 1] += lam;
      a1[k - 1] += -2 * lam; a1[k] += -2 * lam; a2[k - 1] += lam;
    }
    var d = new Float64Array(n), l1 = new Float64Array(n), l2 = new Float64Array(n);
    for (k = 0; k < n; k++) {
      d[k] = a0[k] - (k >= 1 ? l1[k - 1] * l1[k - 1] * d[k - 1] : 0) - (k >= 2 ? l2[k - 2] * l2[k - 2] * d[k - 2] : 0);
      if (k + 1 < n) l1[k] = (a1[k] - (k >= 1 ? l2[k - 1] * l1[k - 1] * d[k - 1] : 0)) / d[k];
      if (k + 2 < n) l2[k] = a2[k] / d[k];
    }
    var x = new Float64Array(n);
    for (k = 0; k < n; k++) x[k] = r[k] - (k >= 1 ? l1[k - 1] * x[k - 1] : 0) - (k >= 2 ? l2[k - 2] * x[k - 2] : 0);
    for (k = 0; k < n; k++) x[k] /= d[k];
    for (k = n - 1; k >= 0; k--) x[k] -= (k + 1 < n ? l1[k] * x[k + 1] : 0) + (k + 2 < n ? l2[k] * x[k + 2] : 0);
    z = x;
    var bad = 0;
    for (k = 0; k < n; k++) if (z[k] > U[k] + 1e-5) { bad++; W[k] = Math.max(W[k] * 8, 100); Y[k] = U[k]; }
    if (!bad) break;
  }
  return Array.prototype.slice.call(z);
}
function heightChunk(M, who, ta, tb) {
  var hp = M.medSpan / 24, n = Math.max(8, Math.ceil((tb - ta) / hp)), ts = [], y = [], U = [];
  hp = (tb - ta) / n;
  M._noDrag = true;
  for (var k = 0; k <= n; k++) { var t = ta + k * hp, S = legState(M, who, t, true); ts.push(t); y.push(S.target); U.push(S.cap - 0.002); }
  M._noDrag = false;
  var tau = HEIGHT_TAU, h = hp * M.secRef, lam = Math.pow(tau / h, 4);
  return new Spline(ts, smoothUnder(y, U, lam));
}
function hipHeight(M, who, t) {
  M._z = M._z || {};
  if (M.periodic) {   // one solve over three cycles; the middle one is used
    var key = who; if (!M._z[key]) M._z[key] = heightChunk(M, who, -M.cycle, 2 * M.cycle);
    return M._z[key].at(t);
  }
  // a route: chunks of four cycles solved as needed, each with a cycle's margin either side, blended where they overlap
  var L = 4 * M.cycle, pad = M.cycle, t0 = M.spT[0], c = Math.floor((t - t0) / L), f = (t - t0) / L - c;
  var get = function (ci) { var k2 = who + ci; if (!M._z[k2]) M._z[k2] = heightChunk(M, who, Math.max(t0, t0 + ci * L - pad), Math.min(M.spT[1], t0 + (ci + 1) * L + pad)); return M._z[k2]; };
  var z = get(c).at(t);
  if (f > 0.85 && t0 + (c + 1) * L < M.spT[1]) { var u = smooth((f - 0.85) / 0.15 * 0.5); z = lerp(z, get(c + 1).at(t), u); }
  else if (f < 0.15 && c > 0) { var u2 = smooth(0.5 + f / 0.15 * 0.5); z = lerp(get(c - 1).at(t), z, u2); }
  return z;
}
/* a planted heel up just as far as the leg needs (no further than lim) to reach it from the hip */
function heelForReach(b, f, hip, lim) {
  var L = legLen(b) * (REACH + 0.002), reachAt = function (al) { var an = footPoints(b, { p: f.p, yaw: f.yaw, alpha: al, toe: Math.max(0, al) }).ankle; return len3(sub3(an, hip)); };
  if (reachAt(f.alpha) <= L) return f.alpha;
  var lo = Math.max(0, f.alpha), hi = Math.max(lo, lim);
  if (reachAt(hi) > L) {   // the ankle comes nearest the hip somewhere short of the full rise (past it the ankle swings over the ball): take the nearest
    var a = lo, c = hi, gr = 0.381966;
    for (var k = 0; k < 24; k++) { var m1 = a + gr * (c - a), m2 = c - gr * (c - a); if (reachAt(m1) < reachAt(m2)) c = m2; else a = m1; }
    hi = (a + c) / 2; if (reachAt(hi) > L) return hi;
    lo = Math.max(0, f.alpha);
  }
  for (var it = 0; it < 20; it++) { var mid = (lo + hi) / 2; if (reachAt(mid) > L) lo = mid; else hi = mid; }
  return hi;
}
/* a planted foot as the leg can hold it: the heel up as far as it must be (a foot carrying most of the weight to
   MAX_RISE, one letting go to 45°, a foot in the air pointed to 70°); a foot letting go that still can't be reached
   slides along the floor toward the hip (the back foot of a step drawn after the body) just as far as it must */
function legFit(M, who, S, P, ft) {
  var b = S.b, f = S.feet[ft], hip = frameAt(P, S.pf.f, S.pf.l, S.pf.u, 0, ft === 'L' ? b.hipHalf : -b.hipHalf, 0), w = S.w;
  var carrying = f.planted && (w[ft] >= 0.45 || M.seq[S.i][who].sup === ft), lim = !f.planted ? 70 * DEG : carrying ? MAX_RISE : 45 * DEG;
  f.alphaFw = f.alpha;
  var al = heelForReach(b, f, hip, Math.max(f.alpha, lim));
  if (al > f.alpha + 1e-4) { f.alpha = al; f.toe = Math.max(f.toe, al); f.peel = al; }
  if (f.planted && !carrying && f.p[2] < 1e-6) {
    var Lr = legLen(b) * (REACH + 0.002), reach = function (x, y) { return len3(sub3(footPoints(b, { p: [x, y, 0], yaw: f.yaw, alpha: f.alpha, toe: f.toe }).ankle, hip)); };
    if (reach(f.p[0], f.p[1]) > Lr) {
      var dx = hip[0] - f.p[0], dy = hip[1] - f.p[1], d = Math.hypot(dx, dy) || 1e-9, lo = 0, hi = d;
      for (var it = 0; it < 24; it++) { var m = (lo + hi) / 2; if (reach(f.p[0] + dx / d * m, f.p[1] + dy / d * m) > Lr) lo = m; else hi = m; }
      f.p = [f.p[0] + dx / d * hi, f.p[1] + dy / d * hi, 0]; f.drag = hi;
    }
  }
  S.fp[ft] = footPoints(b, f);
}
function slideAt(M, who, ft, t) {   // where a planted foot really is at t (x, y), after any slide
  var S = legState(M, who, t), P = [S.Pxy[0], S.Pxy[1], hipHeight(M, who, t)];
  legFit(M, who, S, P, ft);
  return [S.feet[ft].p[0], S.feet[ft].p[1]];
}
function kinematics(M, t) {
  var out = { t: t };
  ['lead', 'follow'].forEach(function (who) {
    var S = legState(M, who, t), b = S.b, w = S.w, feet = S.feet, fp = S.fp, pf = S.pf;
    out.couple = S.cp; out.i = S.i;
    var z = hipHeight(M, who, t);
    var P = [S.Pxy[0], S.Pxy[1], z];
    legFit(M, who, S, P, 'L'); legFit(M, who, S, P, 'R'); fp = S.fp;
    out[who] = { who: who, b: b, h: S.h, B: S.B, w: w, feet: feet, fp: fp, P: P, pf: pf, csway: S.csway, com: [S.Pxy[0], S.Pxy[1], z + 0.02 * b.H] };
  });
  return out;
}

/* the hand on the partner, and a hand's frame and finger joints */
function handFrame(W, dir, palm) { var d = norm3(dir), n = norm3(sub3(palm, sc3(d, dot3(palm, d)))), s = cross3(n, d); return { d: d, n: n, s: s, W: W }; }
function fingers(b, H, curl, side) {   // knuckle, middle joint, end joint, tip for four fingers, and the thumb
  var hl = b.hand, out = [], spread = [-0.022, -0.007, 0.008, 0.022].map(function (x) { return x * hl / 0.19; });
  var len = [[0.23, 0.14, 0.1], [0.26, 0.16, 0.11], [0.25, 0.155, 0.105], [0.2, 0.12, 0.09]];
  var c = curl * DEG, sgn = side === 'L' ? 1 : -1;
  spread.forEach(function (o, fi) {
    var p = add3(add3(H.W, sc3(H.d, 0.44 * hl)), sc3(H.s, o * sgn)), dirF = H.d, pts = [p], a = 0;
    len[fi].forEach(function (lq) { a += c; var dd = add3(sc3(dirF, Math.cos(a)), sc3(H.n, Math.sin(a))); p = add3(p, sc3(dd, lq * hl)); pts.push(p); });   // folding toward the palm
    out.push(pts);
  });
  var tb = add3(add3(H.W, sc3(H.d, 0.12 * hl)), sc3(H.s, 0.03 * sgn * hl / 0.19)), td = norm3(add3(add3(H.d, sc3(H.s, 0.7 * sgn)), sc3(H.n, 0.35 + c * 0.3)));   // the thumb in front of the palm
  out.push([tb, add3(tb, sc3(td, 0.18 * hl)), add3(tb, sc3(td, 0.32 * hl)), add3(tb, sc3(td, 0.42 * hl))]);
  return out;
}

/* the whole body: every joint the floor chart can show */
function skeleton(M, K) {
  var H = M.hold, out = {};
  // torsos first (the hands are placed on the partner)
  ['lead', 'follow'].forEach(function (who) {
    var D = K[who], b = D.b, lead = who === 'lead';
    var lean = (lead ? H.leanLead : H.leanFollow) * DEG, side = lead ? 0 : (H.sideFollow || 0) * DEG;
    var cf = bodyFrame(D.h, lean, D.csway + side * 0);
    var tilt = bodyFrame(D.h, lean, D.csway + (lead ? 0 : -side));   // she inclines a little to her left in a ballroom hold
    var P = D.P, up = tilt.u;
    var J = { pelvis: P, hipL: frameAt(P, D.pf.f, D.pf.l, D.pf.u, 0, b.hipHalf, 0), hipR: frameAt(P, D.pf.f, D.pf.l, D.pf.u, 0, -b.hipHalf, 0) };
    J.waist = madd(madd(P, D.pf.u, (b.waistZ - b.hipZ) * 0.55), up, (b.waistZ - b.hipZ) * 0.45);
    J.chest = madd(J.waist, up, b.chestZ - b.waistZ);
    J.neck = madd(J.chest, up, b.neckZ - b.chestZ);
    var shC = madd(J.chest, up, b.shZ - b.chestZ);
    J.shL = madd(shC, tilt.l, b.shHalf); J.shR = madd(shC, tilt.l, -b.shHalf);
    var hd = lead ? H.headLead : H.headFollow, hf = bodyFrame(D.h + hd[0] * DEG, lean - hd[1] * DEG, D.csway + (lead ? 0 : -side * 1.5));
    J.head = madd(J.neck, hf.u, b.headZ - b.neckZ); J.headF = hf;
    J.frame = tilt;
    out[who] = J;
  });
  // legs. The knee points between where the foot points and where the hips face; and where the partner's legs are in
  // the way, the hip turns the knee aside (its rotation, up to 35°), as little as it must: his legs first against
  // hers as they would be, then hers against his as they are
  var legPose = function (who, s, rot) {
    var D = K[who], b = D.b, J = out[who], fpp = D.fp[s], hip = J['hip' + s], pole = add3(add3(sc3(fpp.dir, 0.5), sc3(D.pf.f, 0.5)), [0, 0, 0.12]);
    pole = add3(pole, sc3(D.pf.l, s === 'L' ? 0.05 : -0.05));
    if (rot) { var ax = norm3(sub3(fpp.ankle, hip)), c = Math.cos(rot), si = Math.sin(rot); pole = add3(add3(sc3(pole, c), sc3(cross3(ax, pole), si)), sc3(ax, dot3(ax, pole) * (1 - c))); }
    return ik(hip, fpp.ankle, b.thigh, b.shank, pole);
  };
  var setLeg = function (who, s, r) { var D = K[who], J = out[who], fpp = D.fp[s]; J['knee' + s] = r.mid; J['ankle' + s] = r.end; J['over' + s] = r.over; J['heel' + s] = fpp.heel; J['ball' + s] = fpp.ball; J['toe' + s] = fpp.toe; };
  ['lead', 'follow'].forEach(function (who) { ['L', 'R'].forEach(function (s) { setLeg(who, s, legPose(who, s, 0)); }); });
  var segGap = function (a1, b1, ra, a2, b2, rb) { return segDist3(a1, b1, a2, b2) - ra - rb; };
  var clearOf = function (who, s, r) {   // the nearest this leg (thigh, shank) comes to the partner's legs, less their thicknesses
    var o = who === 'lead' ? 'follow' : 'lead', J = out[who], P = out[o], m = who === 'lead', hip = J['hip' + s], g = 1;
    ['L', 'R'].forEach(function (s2) {
      var ph = P['hip' + s2], pk = P['knee' + s2], pa = P['ankle' + s2], tr = m ? 0.064 : 0.07, sr = m ? 0.04 : 0.043;
      g = Math.min(g, segGap(hip, r.mid, m ? 0.07 : 0.064, ph, pk, tr), segGap(hip, r.mid, m ? 0.07 : 0.064, pk, pa, sr), segGap(r.mid, r.end, m ? 0.043 : 0.04, ph, pk, tr), segGap(r.mid, r.end, m ? 0.043 : 0.04, pk, pa, sr));
    });
    return g;
  };
  ['lead', 'follow'].forEach(function (who) { ['L', 'R'].forEach(function (s) {
    var r0 = legPose(who, s, 0); if (clearOf(who, s, r0) > 0.006) return;
    var lim = 35 * DEG, cost = function (a) { var g = clearOf(who, s, legPose(who, s, a)); return Math.pow(a / lim, 2) * 0.0004 + Math.pow(Math.max(0, 0.006 - g), 2); };
    var best = 0, bc = cost(0); [-lim, -lim / 2, lim / 2, lim].forEach(function (a) { var c = cost(a); if (c < bc) { bc = c; best = a; } });
    var lo = Math.max(-lim, best - lim / 2), hi = Math.min(lim, best + lim / 2), gr = 0.381966;
    for (var it = 0; it < 18; it++) { var m1 = lo + gr * (hi - lo), m2 = hi - gr * (hi - lo); if (cost(m1) < cost(m2)) hi = m2; else lo = m1; }
    setLeg(who, s, legPose(who, s, (lo + hi) / 2));
  }); });
  // arms in the hold
  var L = out.lead, Fo = out.follow, bl = K.lead.b, bf = K.follow.b, lf = L.frame, ff = Fo.frame;
  var sep = len3(sub3(Fo.chest, L.chest));
  var joined = frameAt(L.chest, lf.f, lf.l, lf.u, H.joined[0] * sep, H.joined[1], H.joined[2]);
  // when the partners lean away from each other the hands go with them: the joined hands drift toward the
  // point between the two shoulders until both arms reach, and his right hand slides round her back toward her side
  var reachOf = function (b) { return 0.975 * (b.upper + b.fore) + 0.42 * b.hand; };
  // a hand that can't reach where the hold puts it slides along the partner toward where it can (by bisection), and
  // if even that is too far it stays at arm's length on the line toward it
  var slide = function (ideal, fallback, ok) {
    if (ok(ideal)) return ideal;
    if (!ok(fallback)) return fallback;
    var lo = 0, hi = 1; for (var k = 0; k < 18; k++) { var m = (lo + hi) / 2; if (ok(lerp3(ideal, fallback, m))) hi = m; else lo = m; }
    return lerp3(ideal, fallback, hi);
  };
  var clampTo = function (p, sh, r) { var d = sub3(p, sh), l = len3(d); return l <= r ? p : add3(sh, sc3(d, r / l)); };
  var midSh = lerp3(L.shL, Fo.shR, 0.5);
  joined = slide(joined, midSh, function (q) { return len3(sub3(q, L.shL)) <= reachOf(bl) && len3(sub3(q, Fo.shR)) <= reachOf(bf); });
  joined = clampTo(clampTo(joined, L.shL, reachOf(bl)), Fo.shR, reachOf(bf));
  var bk = H.back[M.hand] || H.back.blade, onBack = frameAt(Fo.chest, ff.f, ff.l, ff.u, bk[0], bk[1], bk[2]);
  var herSide = frameAt(Fo.chest, ff.f, ff.l, ff.u, -0.02, 0.15, bk[2]);
  onBack = clampTo(slide(onBack, herSide, function (q) { return len3(sub3(q, L.shR)) <= reachOf(bl); }), L.shR, reachOf(bl));
  var arm = function (who, s, target, palm, dirHint, pole, curl) {
    var D = K[who], b = D.b, J = out[who], sh = J['sh' + s];
    var dir = norm3(dirHint), wrist = madd(target, dir, -0.42 * b.hand), dw = sub3(wrist, sh), lw = len3(dw), rr = 0.999 * (b.upper + b.fore);
    if (lw > rr) wrist = add3(sh, sc3(dw, rr / lw));   // at arm's length: the hand stays as near the hold as it can
    var r = ik(sh, wrist, b.upper, b.fore, pole);
    J['elbow' + s] = r.mid; J['wrist' + s] = r.end; J['armOver' + s] = r.over;
    var hf = handFrame(r.end, dir, palm); J['hand' + s] = hf; J['fingers' + s] = fingers(b, hf, curl, s); J['curl' + s] = curl;
  };
  // his left hand and her right, palm to palm, fingers up and a little forward
  var palmToHer = norm3(sub3(Fo.chest, L.chest));
  arm('lead', 'L', joined, palmToHer, add3([0, 0, 1], sc3(lf.l, 0.35)), add3(add3(lf.l, sc3(lf.u, -0.55)), sc3(lf.f, -0.25)), H.curlJoined);
  arm('follow', 'R', madd(joined, palmToHer, 0.032), sc3(palmToHer, -1), add3([0, 0, 1], sc3(ff.l, -0.35)), add3(add3(sc3(ff.l, -1), sc3(ff.u, -0.55)), sc3(ff.f, -0.25)), H.curlJoined);
  // his right hand on her back, palm against it, fingers toward her spine
  arm('lead', 'R', onBack, ff.f, add3(sc3(ff.l, -1), sc3(ff.u, -0.15)), add3(add3(sc3(lf.l, -1), sc3(lf.u, H.elbowUp - 0.25)), sc3(lf.f, -0.1)), H.curlBack);
  // her left hand on his right arm (ballroom) or on his shoulder / round his back
  var tgt, palm, dirH;
  if (H.herHand === 'arm') { tgt = madd(lerp3(L.shR, L.elbowR, 0.42), lf.u, 0.045); palm = [0, 0, -1]; dirH = norm3(sub3(L.shR, L.elbowR)); }
  else { tgt = frameAt(L.chest, lf.f, lf.l, lf.u, -0.06, -0.12, 0.13); palm = sc3(lf.f, 1); dirH = add3(sc3(lf.l, 1), sc3(lf.u, -0.1)); }
  var hisFront = frameAt(L.chest, lf.f, lf.l, lf.u, 0.06, -0.16, 0.12);
  tgt = clampTo(slide(tgt, hisFront, function (q) { return len3(sub3(q, Fo.shL)) <= reachOf(bf); }), Fo.shL, reachOf(bf));
  arm('follow', 'L', tgt, palm, dirH, add3(add3(ff.l, sc3(ff.u, H.elbowUp + 0.05)), sc3(ff.f, -0.15)), H.curlArm);
  return out;
}

/* ── forces and muscles ───────────────────────────────────────────────────────────────────────
   Inverse dynamics, one mechanism for every joint (Newton–Euler, from the floor up and from the hands in):
   · each dancer presses the floor where the pendulum put the pressure (under the foot or feet that carry the weight,
     rolling heel to ball as the footwork goes); the floor's push passes through that point toward the centre of mass,
     its vertical part what the body's vertical motion needs, m·(g + z'');
   · whatever else moves the body comes through the hold (Newton's third law: the partner's pull is equal and opposite);
   · segment by segment (foot, shank, thigh; hand and forearm, upper arm; the upper body over the lumbar spine), the
     joint's force and moment are what the segment's own mass and acceleration and the forces at its ends require
     (segment masses, centres and radii of gyration: Dempster via Winter);
   · a muscle's activation is the moment its joint must produce in its direction, over a typical maximal voluntary
     moment for that action, scaled by body mass. How a joint's moment is shared among the muscles that can make it is
     the one choice here that physics doesn't settle (fixed shares). */
var MVC = { pf: 150, df: 45, kext: 220, kflex: 120, hext: 200, hflex: 140, habd: 120, hadd: 110, tflex: 150, text: 250, tlat: 150, trot: 70,
  shflex: 70, shext: 80, shabd: 60, shadd: 80, eflex: 70, eext: 55 };
var MUSCLES = ['glute_max', 'glute_med', 'iliopsoas', 'adductors', 'quads', 'hamstrings', 'gastroc', 'soleus', 'tib_ant', 'deltoid', 'trapezius', 'pectoralis', 'latissimus', 'biceps', 'triceps', 'forearm', 'abs', 'obliques', 'erector'];
var GV = [0, 0, -G];
function segAcc(pm, p, pp, e) { return [(pm[0] - 2 * p[0] + pp[0]) / (e * e), (pm[1] - 2 * p[1] + pp[1]) / (e * e), (pm[2] - 2 * p[2] + pp[2]) / (e * e)]; }
function segAlpha(um, u, up, e) { return cross3(u, segAcc(um, u, up, e)); }   // angular acceleration of a segment from its axis
function forces(M, K, Km, Kp, J, Jm, Jp, eps) {
  var out = {}, ref = M.lip && M.lip.ref, Hsum = [0, 0];
  ['lead', 'follow'].forEach(function (who) {
    var D = K[who], b = D.b, m = b.mass, sc = m / 75, Jw = J[who], Jmw = Jm[who], Jpw = Jp[who], A = {};
    MUSCLES.forEach(function (n) { A[n + 'L'] = 0; A[n + 'R'] = 0; });
    var a = segAcc(Km[who].com, D.com, Kp[who].com, eps), c = D.com;
    var p = ref ? [ref[who].x.at(K.tLocal), ref[who].y.at(K.tLocal)] : [c[0], c[1]];
    var wSum = D.w.L * (D.feet.L.planted ? 1 : 0) + D.w.R * (D.feet.R.planted ? 1 : 0);
    var Fz = wSum > 1e-3 ? Math.max(0, m * (G + a[2])) : 0;
    var Fh = [Fz * (c[0] - p[0]) / c[2], Fz * (c[1] - p[1]) / c[2]];   // through the centre of pressure toward the centre of mass
    var H = [m * a[0] - Fh[0], m * a[1] - Fh[1]];                        // the rest comes through the hold
    D.zmp = p; D.acc = a; D.grf = [Fh[0], Fh[1], Fz]; D.hold = H; Hsum[0] += H[0]; Hsum[1] += H[1];
    // ── legs: foot, shank, thigh ──
    var cop = {};
    ['L', 'R'].forEach(function (sd) {
      var f = D.feet[sd], wv = f.planted && wSum > 1e-3 ? D.w[sd] / wSum : 0, cx = contactX(b, f.alpha), d2 = F2(f.yaw);
      var C = [f.p[0] + d2[0] * cx, f.p[1] + d2[1] * cx, 0];
      cop[sd] = { x: cx, y: 0, p: C, w: wv };
      var Fg = [Fh[0] * wv, Fh[1] * wv, Fz * wv];
      var hip = Jw['hip' + sd], knee = Jw['knee' + sd], ank = Jw['ankle' + sd], ball = Jw['ball' + sd];
      var pf = lerp3(ank, ball, 0.5), ps = lerp3(knee, ank, 0.433), pt = lerp3(hip, knee, 0.433);
      var pfm = lerp3(Jmw['ankle' + sd], Jmw['ball' + sd], 0.5), pfp = lerp3(Jpw['ankle' + sd], Jpw['ball' + sd], 0.5);
      var psm = lerp3(Jmw['knee' + sd], Jmw['ankle' + sd], 0.433), psp = lerp3(Jpw['knee' + sd], Jpw['ankle' + sd], 0.433);
      var ptm = lerp3(Jmw['hip' + sd], Jmw['knee' + sd], 0.433), ptp = lerp3(Jpw['hip' + sd], Jpw['knee' + sd], 0.433);
      var uf = norm3(sub3(ball, ank)), us = norm3(sub3(ank, knee)), ut = norm3(sub3(knee, hip));
      var al = function (P, Q, Pm, Qm, Pp, Qp) { return segAlpha(norm3(sub3(Qm, Pm)), norm3(sub3(Q, P)), norm3(sub3(Qp, Pp)), eps); };
      var Lf = len3(sub3(ball, ank)), If = b.m.foot * Math.pow(0.475 * Lf, 2), Is = b.m.shank * Math.pow(0.302 * b.shank, 2), It = b.m.thigh * Math.pow(0.323 * b.thigh, 2);
      var af = segAcc(pfm, pf, pfp, eps), as = segAcc(psm, ps, psp, eps), at = segAcc(ptm, pt, ptp, eps);
      var alf = al(ank, ball, Jmw['ankle' + sd], Jmw['ball' + sd], Jpw['ankle' + sd], Jpw['ball' + sd]);
      var als = al(knee, ank, Jmw['knee' + sd], Jmw['ankle' + sd], Jpw['knee' + sd], Jpw['ankle' + sd]);
      var alt = al(hip, knee, Jmw['hip' + sd], Jmw['knee' + sd], Jpw['hip' + sd], Jpw['knee' + sd]);
      var Fa = sub3(sc3(sub3(af, GV), b.m.foot), Fg);
      var Ma = sub3(sub3(sc3(alf, If), cross3(sub3(C, pf), Fg)), cross3(sub3(ank, pf), Fa));
      var Fk = add3(sc3(sub3(as, GV), b.m.shank), Fa);
      var Mk = add3(sub3(add3(sc3(als, Is), Ma), cross3(sub3(knee, ps), Fk)), cross3(sub3(ank, ps), Fa));
      var Fhp = add3(sc3(sub3(at, GV), b.m.thigh), Fk);
      var Mh = add3(sub3(add3(sc3(alt, It), Mk), cross3(sub3(hip, pt), Fhp)), cross3(sub3(knee, pt), Fk));
      var lf = [-d2[1], d2[0], 0], kx = cross3(ut, us), kl = len3(kx), kax = kl > 0.05 ? sc3(kx, 1 / kl) : D.pf.l;
      if (kl <= 0.05 && kl > 0) kax = norm3(lerp3(D.pf.l, sc3(kx, 1 / kl), kl / 0.05));
      var pfM = dot3(Ma, lf), knM = -dot3(Mk, kax), hxM = dot3(Mh, D.pf.l), abM = dot3(Mh, D.pf.f) * (sd === 'L' ? 1 : -1);
      var pfa = Math.max(0, pfM) / (MVC.pf * sc), dfa = Math.max(0, -pfM) / (MVC.df * sc);
      A['soleus' + sd] += 0.55 * pfa; A['gastroc' + sd] += 0.45 * pfa; A['tib_ant' + sd] += dfa;
      var kea = Math.max(0, knM) / (MVC.kext * sc), kfa = Math.max(0, -knM) / (MVC.kflex * sc);
      A['quads' + sd] += kea; A['hamstrings' + sd] += 0.75 * kfa; A['gastroc' + sd] += 0.25 * kfa;
      var hea = Math.max(0, hxM) / (MVC.hext * sc), hfa = Math.max(0, -hxM) / (MVC.hflex * sc);
      A['glute_max' + sd] += 0.55 * hea; A['hamstrings' + sd] += 0.45 * hea; A['iliopsoas' + sd] += hfa;
      A['glute_med' + sd] += Math.max(0, abM) / (MVC.habd * sc); A['adductors' + sd] += Math.max(0, -abM) / (MVC.hadd * sc);
      cop[sd].M = { ankle: pfM, knee: knM, hip: hxM, abd: abM };
    });
    D.cop = cop;
    // ── arms: the hold's force reaches each dancer through both hands (half each: how it divides between them is
    // not something the motion decides) ──
    var Hh = [H[0] / 2, H[1] / 2, 0], fr = Jw.frame;
    ['L', 'R'].forEach(function (sd) {
      var sh = Jw['sh' + sd], el = Jw['elbow' + sd], wr = Jw['wrist' + sd], hd = Jw['hand' + sd], tip = hd ? madd(hd.W, hd.d, 0.5 * b.hand) : wr;
      var mfh = b.m.fore + b.m.hand, pfh = lerp3(el, tip, 0.55), pu = lerp3(sh, el, 0.436);
      var g3 = function (JJ, k) { var hh = JJ['hand' + sd]; return k === 'tip' ? (hh ? madd(hh.W, hh.d, 0.5 * b.hand) : JJ['wrist' + sd]) : JJ[k + sd]; };
      var pfhm = lerp3(Jmw['elbow' + sd], g3(Jmw, 'tip'), 0.55), pfhp = lerp3(Jpw['elbow' + sd], g3(Jpw, 'tip'), 0.55);
      var pum = lerp3(Jmw['sh' + sd], Jmw['elbow' + sd], 0.436), pup = lerp3(Jpw['sh' + sd], Jpw['elbow' + sd], 0.436);
      var afh = segAcc(pfhm, pfh, pfhp, eps), au = segAcc(pum, pu, pup, eps);
      var Fe = sub3(sc3(sub3(afh, GV), mfh), Hh);
      var Me = sub3(sc3(cross3(sub3(tip, pfh), Hh), -1), cross3(sub3(el, pfh), Fe));
      var Fs = add3(sc3(sub3(au, GV), b.m.upper), Fe);
      var Ms = add3(sub3(Me, cross3(sub3(sh, pu), Fs)), cross3(sub3(el, pu), Fe));
      var ke = cross3(norm3(sub3(el, sh)), norm3(sub3(wr, el))), kel = len3(ke), ekax = kel > 1e-3 ? sc3(ke, 1 / kel) : fr.l;
      var eM = dot3(Me, ekax), sfl = -dot3(Ms, fr.l), sab = dot3(Ms, fr.f) * (sd === 'L' ? 1 : -1);
      A['biceps' + sd] += 0.8 * Math.max(0, eM) / (MVC.eflex * sc); A['forearm' + sd] += 0.2 * Math.max(0, eM) / (MVC.eflex * sc); A['triceps' + sd] += Math.max(0, -eM) / (MVC.eext * sc);
      var sfa = Math.max(0, sfl) / (MVC.shflex * sc), sea = Math.max(0, -sfl) / (MVC.shext * sc), saa = Math.max(0, sab) / (MVC.shabd * sc), sda = Math.max(0, -sab) / (MVC.shadd * sc);
      A['deltoid' + sd] += 0.6 * sfa + 0.4 * sea + 0.8 * saa; A['pectoralis' + sd] += 0.4 * sfa + 0.5 * sda; A['latissimus' + sd] += 0.6 * sea + 0.5 * sda; A['trapezius' + sd] += 0.2 * saa;
      A['forearm' + sd] += (Jw['curl' + sd] || 0) > 30 ? 0.08 : 0.03;   // a grip
    });
    // ── the upper body over the lumbar spine: its weight and acceleration, the hold at the hands, the turn ──
    var mub = b.m.trunk * 0.72 + b.m.head + 2 * (b.m.upper + b.m.fore + b.m.hand), L5 = Jw.waist, pub = lerp3(Jw.waist, Jw.neck, 0.45);
    var pubm = lerp3(Jmw.waist, Jmw.neck, 0.45), pubp = lerp3(Jpw.waist, Jpw.neck, 0.45), aub = segAcc(pubm, pub, pubp, eps);
    var Mt = cross3(sub3(pub, L5), sc3(sub3(aub, GV), mub));
    ['L', 'R'].forEach(function (sd) { var hd = Jw['hand' + sd], ph = hd ? hd.W : Jw['wrist' + sd]; Mt = sub3(Mt, cross3(sub3(ph, L5), Hh)); });
    var Iax = mub * 0.012, thDD = (Km.couple.th - 2 * K.couple.th + Kp.couple.th) / (eps * eps);
    var tfl = dot3(Mt, fr.l), tlat = dot3(Mt, fr.f), trot = dot3(Mt, fr.u) + Iax * thDD;
    A.absL += Math.max(0, tfl) / (MVC.tflex * sc); A.absR = A.absL;
    A.erectorL += Math.max(0, -tfl) / (MVC.text * sc); A.erectorR = A.erectorL;
    A.obliquesR += Math.max(0, tlat) / (MVC.tlat * sc); A.obliquesL += Math.max(0, -tlat) / (MVC.tlat * sc);
    A.obliquesL += 0.5 * Math.abs(trot) / (MVC.trot * sc); A.obliquesR += 0.5 * Math.abs(trot) / (MVC.trot * sc);
    for (var nm in A) A[nm] = clamp01(A[nm]);
    out[who] = A;
  });
  out.holdImbalance = Math.hypot(Hsum[0], Hsum[1]);   // Newton's third law across the hold: how far the two pulls fail to cancel
  return out;
}

/* pressure under each foot: where it touches, how hard (fractions of body weight), round the centre of pressure */
var ZONES = [['heel', -0.62, 0.0, 0.17], ['mid', -0.33, -0.12, 0.12], ['ball1', 0.0, 0.1, 0.115], ['ball2', 0.01, -0.01, 0.105], ['ball5', -0.05, -0.13, 0.095],
  ['hallux', 0.19, 0.09, 0.075], ['toes', 0.15, -0.07, 0.07]];   // [name, x from the ball along the foot, y toward the big-toe side, radius] in foot lengths
function pressure(M, K) {
  var out = {};
  ['lead', 'follow'].forEach(function (who) {
    var D = K[who], b = D.b, res = {}, az = D.acc ? D.acc[2] : 0;
    ['L', 'R'].forEach(function (sd) {
      var f = D.feet[sd], c = D.cop[sd], L = b.foot, dir = [Math.cos(f.yaw), Math.sin(f.yaw)], lf = [-dir[1], dir[0]], inner = sd === 'L' ? -1 : 1;   // the big toe is on the inside
      var load = f.planted ? D.w[sd] * (1 + az / G) : 0, zs = [], tot = 0;
      ZONES.forEach(function (z) {
        var x = z[1] * L, y = z[2] * L * inner, touch = 1;
        if (f.alpha > 2 * DEG && z[0] === 'heel') touch = 0;
        if (f.alpha > 2 * DEG && z[0] === 'mid') touch = 0.15;
        if (f.alpha < -2 * DEG && z[0] !== 'heel') touch = 0;
        var g = touch * Math.exp(-(Math.pow(x - c.x, 2) + 0.5 * Math.pow(y - c.y * 0.7, 2)) / Math.pow(0.24 * L, 2));
        zs.push({ zone: z[0], x: f.p[0] + dir[0] * x + lf[0] * y, y: f.p[1] + dir[1] * x + lf[1] * y, r: z[3] * L, g: g }); tot += g;
      });
      zs.forEach(function (z) { z.p = tot > 0 ? load * z.g / tot : 0; delete z.g; });
      res[sd] = zs;
    });
    out[who] = res;
  });
  return out;
}

/* ── the public pose: everything at time t ───────────────────────────────────────────────────── */
function poseLocal(M, t0) {
  var eps = 0.02, ep = eps / M.secRef;
  var K = kinematics(M, t0), Km = kinematics(M, t0 - ep), Kp = kinematics(M, t0 + ep);
  K.tLocal = t0; Km.tLocal = t0 - ep; Kp.tLocal = t0 + ep;
  var J = skeleton(M, K), Jm = skeleton(M, Km), Jp = skeleton(M, Kp);
  var A = forces(M, K, Km, Kp, J, Jm, Jp, eps), imb = A.holdImbalance; delete A.holdImbalance;
  var Pz = pressure(M, K);
  return { K: K, J: J, A: A, P: Pz, holdImbalance: imb };
}
function mapPose(M, P, c) {   // carry a pose c cycles on (periodic figures)
  if (!c) return P;
  var map = M.cmap, ang = c * map.th, cs = Math.cos(ang), sn = Math.sin(ang);
  var tp = function (p) { var q = map.apply([p[0], p[1]], c); return [q[0], q[1], p[2]]; };
  var tv = function (v) { return [cs * v[0] - sn * v[1], sn * v[0] + cs * v[1], v[2]]; };
  var walk = function (o, depth) {
    if (!o || typeof o !== 'object' || depth > 6) return o;
    if (Array.isArray(o)) { if (o.length === 3 && typeof o[0] === 'number') return tp(o); return o.map(function (x) { return walk(x, depth + 1); }); }
    var r = {};
    for (var k in o) {
      var v = o[k];
      if ((k === 'f' || k === 'l' || k === 'u' || k === 'd' || k === 'n' || k === 's' || k === 'dir') && Array.isArray(v) && v.length === 3) r[k] = tv(v);
      else if (k === 'yaw' || k === 'h' || k === 'th') r[k] = v + ang;
      else if (k === 'b' || k === 'w' || k === 'acc') r[k] = v;
      else if ((k === 'C' || k === 'B' || k === 'BL' || k === 'BF' || k === 'zmp' || k === 'from' || k === 'to' || k === 'ctrl') && Array.isArray(v) && v.length === 2) { var q = map.apply(v, c); r[k] = q; }
      else if (k === 'x' && typeof o.y === 'number' && typeof v === 'number' && o.zone) { var q2 = map.apply([o.x, o.y], c); r.x = q2[0]; r.y = q2[1]; }
      else if (k === 'y' && o.zone) { /* set with x */ }
      else r[k] = walk(v, depth + 1);
    }
    return r;
  };
  return walk(P, 0);
}
function pose(M, t) {
  if (M.periodic) {
    var c = Math.floor(t / M.cycle), t0 = t - c * M.cycle;
    var P = poseLocal(M, t0); P.t = t; P.c = c;
    return mapPose(M, P, c);
  }
  var P2 = poseLocal(M, clamp(t, M.spT[0] + 0.01, M.spT[1] - 0.01)); P2.t = t; P2.c = 0;
  return P2;
}
/* the next landings (for the "where the feet are going" marks), in floor coordinates at time t */
function upcoming(M, t, who, count) {
  var c = M.periodic ? Math.floor(t / M.cycle) : 0, t0 = M.periodic ? t - c * M.cycle : t, i = stepIndex(M, t0), out = [];
  for (var j = i + 1; j < M.seq.length && out.length < count; j++) {
    var r = M.seq[j][who]; if (!r.land) continue;
    var p = M.periodic ? M.cmap.apply([r.land.x, r.land.y], c) : [r.land.x, r.land.y];
    out.push({ k: j, foot: r.foot, kind: r.kind, x: p[0], y: p[1], yaw: r.land.yaw + (M.periodic ? c * M.cmap.th : 0), t: M.seq[j].t + (M.periodic ? c * M.cycle : 0) });
  }
  return out;
}
/* where the view should be: the couple's mean progress (smooth) */
function viewCentre(M, t) {
  if (M.periodic) {
    if (M.viewBase === undefined) {   // the couple's mean position over a cycle, less its steady progress
      var D0 = M.cmap.D, acc = [0, 0], K_ = 24;
      for (var q = 0; q < K_; q++) { var tq = (q + 0.5) * M.cycle / K_, C = couple(M, tq).C; acc[0] += (C[0] - (M.endless ? D0[0] * tq / M.cycle : 0)) / K_; acc[1] += (C[1] - (M.endless ? D0[1] * tq / M.cycle : 0)) / K_; }
      M.viewBase = acc;
    }
    if (M.endless) { var D = M.cmap.D; return [M.viewBase[0] + D[0] * t / M.cycle, M.viewBase[1] + D[1] * t / M.cycle]; }
    return M.viewBase.slice();
  }
  var cp = couple(M, clamp(t, M.spT[0], M.spT[1])); return cp.C;
}
/* step k (0..n-1) of the current cycle at time t, and settle times for the step buttons */
function stepNumber(M, t) { var c = Math.floor(t / M.cycle), t0 = t - c * M.cycle, j = M.N.n - 1; for (var q = 0; q < M.N.n; q++) if (M.N.rows[q].t <= t0 + 1e-9) j = q; return j; }
function settleTime(M, gk) { var n = M.N.n, c = Math.floor(gk / n), j = gk - c * n, r = M.N.rows, t0 = c * M.cycle + r[j].t, j2 = j + 1 < n ? j + 1 : 0, t1 = (j + 1 < n ? c : c + 1) * M.cycle + r[j2].t; return t0 + 0.3 * (t1 - t0); }
function stepTime(M, gk) { var n = M.N.n, c = Math.floor(gk / n), j = gk - c * n; return c * M.cycle + M.N.rows[j].t; }

/* compile with the dance's reference tempo (for the physics) */
function build(F, opts) {
  opts = opts || {};
  var M = compile(F, opts);
  // a hop's height is ballistic at the reference tempo: h = g·t²/8 for a flight of t seconds
  var tf = (HOP_B - HOP_A) * M.secRef * (function () { var s = 1e9; for (var j = 0; j < M.N.n; j++) { var r = M.N.rows; if (r[j].lead.kind === 'hop') { var d = (r[(j + 1) % M.N.n].t - r[j].t + M.cycle) % M.cycle || M.cycle; s = Math.min(s, d); } } return s === 1e9 ? 1 : s; })();
  M.hopH = clamp(G * tf * tf / 8, 0.008, 0.06);
  return M;
}

return {
  build: build, pose: pose, upcoming: upcoming, pathAhead: pathAhead, viewCentre: viewCentre, stepNumber: stepNumber, settleTime: settleTime, stepTime: stepTime,
  lodPoint: lodPoint, lodLength: lodLength, LOD: LOD, BODIES: BODIES, STYLES: STYLES, HOLDS: HOLDS, MUSCLES: MUSCLES, ZONES: ZONES,
  footPoints: footPoints, footCapsule: footCapsule, capGap: capGap, kinematics: kinematics, couple: couple, legLen: legLen, RHO: RHO,
  _: { simulate: simulate, compile: compile, solveStep: solveStep, travelDir: travelDir, Spline: Spline, ik: ik, wrapPi: wrapPi, stepIndex: stepIndex, poseLocal: poseLocal }
};
}));
