/* Rhythm Field · physics tests for the floor chart (node test/dance-model.test.js; RF_ONLY=valzer,tango to pick)
   Every figure, in place and travelling, at full and partial turn, sampled finely over several cycles.
   Checks what a body and a floor allow: the steady pattern repeats; steps go where the chart says and
   closes close; planted feet don't slide; no foot overlaps another; legs and arms reach; knees bend the
   right way; the bodies and the partners' legs don't pass through each other; the centre of pressure is
   under the part of the foot on the floor; the floor's sideways push stays within friction; the hold's
   force stays humanly possible and the two pulls through it cancel (Newton's third law); a swinging foot
   moves no faster against its own hip than a leg can swing it; the couple stays on the floor. */
'use strict';
var path = require('path'), root = path.join(__dirname, '..');
global.window = {}; require(path.join(root, 'steps.js'));
var DM = require(path.join(root, 'dance-model.js'));
var STEPS = window.RF.STEPS, DEG = Math.PI / 180;
var fails = 0, notes = [];
function check(ok, label, detail) { if (!ok) { fails++; console.log('  ✗ ' + label + (detail ? ' — ' + detail : '')); } return ok; }
function secPP(st) { return (60 / st.tempo) * (4 / st.pulse); }
function d2(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
function segDist3(p1, q1, p2, q2) {   // closest distance between two 3D segments
  var d1 = [q1[0] - p1[0], q1[1] - p1[1], q1[2] - p1[2]], d2_ = [q2[0] - p2[0], q2[1] - p2[1], q2[2] - p2[2]], r = [p1[0] - p2[0], p1[1] - p2[1], p1[2] - p2[2]];
  var a = d1[0] * d1[0] + d1[1] * d1[1] + d1[2] * d1[2], e = d2_[0] * d2_[0] + d2_[1] * d2_[1] + d2_[2] * d2_[2], f = d2_[0] * r[0] + d2_[1] * r[1] + d2_[2] * r[2];
  var c = d1[0] * r[0] + d1[1] * r[1] + d1[2] * r[2], b = d1[0] * d2_[0] + d1[1] * d2_[1] + d1[2] * d2_[2], den = a * e - b * b, s, t;
  s = den > 1e-12 ? Math.min(1, Math.max(0, (b * f - c * e) / den)) : 0;
  t = (b * s + f) / e; if (t < 0) { t = 0; s = Math.min(1, Math.max(0, -c / a)); } else if (t > 1) { t = 1; s = Math.min(1, Math.max(0, (b - c) / a)); }
  var P = [p1[0] + d1[0] * s, p1[1] + d1[1] * s, p1[2] + d1[2] * s], Q = [p2[0] + d2_[0] * t, p2[1] + d2_[1] * t, p2[2] + d2_[2] * t];
  return Math.hypot(P[0] - Q[0], P[1] - Q[1], P[2] - Q[2]);
}
function kneeAngle(h, k, a) { var u = [h[0] - k[0], h[1] - k[1], h[2] - k[2]], v = [a[0] - k[0], a[1] - k[1], a[2] - k[2]]; var c = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(u[0], u[1], u[2]) * Math.hypot(v[0], v[1], v[2])); return 180 - Math.acos(Math.max(-1, Math.min(1, c))) / DEG; }
function inHull(p, pts, margin) {   // is p inside the convex hull of pts (expanded by margin)? returns the signed distance outside (≤ 0 inside)
  if (pts.length < 3) { var m = 1e9; pts.forEach(function (q) { m = Math.min(m, d2(p, q)); }); return m - margin; }
  pts = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
  var cr = function (o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }, lo = [], up = [];
  pts.forEach(function (q) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); });
  pts.slice().reverse().forEach(function (q) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); });
  var H = lo.slice(0, -1).concat(up.slice(0, -1)), out = -1e9;
  for (var i = 0; i < H.length; i++) { var a = H[i], b = H[(i + 1) % H.length], ex = b[0] - a[0], ey = b[1] - a[1], L = Math.hypot(ex, ey) || 1e-9; out = Math.max(out, ((p[0] - a[0]) * ey - (p[1] - a[1]) * ex) / L); }
  return out - margin;
}

var SUMMARY = [];
var ONLY = process.env.RF_ONLY ? process.env.RF_ONLY.split(',') : null;
STEPS.forEach(function (st) {
  if (ONLY && ONLY.indexOf(st.id) < 0) return;
  [['floor', false], ['floorTravel', true], ['floor', true]].forEach(function (cfg) {
    var F = st[cfg[0]]; if (!F) return;
    if (cfg[0] === 'floor' && cfg[1] && st.floorTravel) return;   // travel uses its own figure when there is one
    var turns = F.steps[F.steps.length - 1][5] ? [1, 0.75, 0.5, 0] : [1];
    turns.forEach(function (turn) {
      var label = st.id + (cfg[1] ? ' travel' : ' in place') + ' turn ' + turn + ' · ' + F.name;
      console.log('\n' + label);
      var sec = secPP(st), M = DM.build(F, { turn: turn, travel: cfg[1], secPerPulseRef: sec });
      var B = DM.BODIES, n = M.n, cyc = M.cycle;
      check(M.periodic ? M.settleError < 5e-3 : true, 'pattern settles', 'error ' + M.settleError.toExponential(2));
      // ── per step: chart conformity ──
      var seq = M.seq, i0 = M.periodic ? 2 * n : Math.min(seq.length - n - 1, 6 * n), worstDir = 0, worstClose = 0, maxLen = 0, holdMax = 0, minLen = 1e9;
      for (var j = 0; j < n; j++) {
        var s = seq[i0 + j], p = seq[i0 + j - 1];
        ['lead', 'follow'].forEach(function (who) {
          var rec = s[who], B1 = who === 'lead' ? s.BL : s.BF, B0 = who === 'lead' ? p.BL : p.BF, D = [B1[0] - B0[0], B1[1] - B0[1]], L = Math.hypot(D[0], D[1]);
          var u = who === 'lead' ? s.uL : s.uF;
          if (u && rec.kind !== 'rec') {
            var ang = Math.acos(Math.max(-1, Math.min(1, (D[0] * u[0] + D[1] * u[1]) / (L || 1e-9)))) / DEG;
            if (L > 0.05) worstDir = Math.max(worstDir, ang);
            maxLen = Math.max(maxLen, L); minLen = Math.min(minLen, L);
          }
          if (rec.kind === 'close') { var o = s.feet[who][rec.foot === 'L' ? 'R' : 'L'], g = DM.capGap(DM.footCapsule([rec.land.x, rec.land.y], rec.land.yaw, B[who]), DM.footCapsule([o.x, o.y], o.yaw, B[who])); worstClose = Math.max(worstClose, g); }
        });
        holdMax = Math.max(holdMax, Math.hypot(s.d[0], s.d[1]) * (s.lead.kind === 'rock' ? 0 : 1));
      }
      check(worstDir < 35, 'every travelling step goes the chart\'s way (within 35°)', 'worst ' + worstDir.toFixed(1) + '°');
      check(worstClose < 0.03, 'closing feet come to rest touching (gap < 3 cm)', 'widest ' + (worstClose * 100).toFixed(1) + ' cm');
      check(maxLen < 0.75, 'no step longer than 0.75 m', 'longest ' + maxLen.toFixed(2) + ' m');
      check(holdMax < 0.06, 'the hold keeps its shape (flex < 6 cm, rocks aside)', 'max ' + (holdMax * 100).toFixed(1) + ' cm');
      // ── continuous ──
      var cycles = M.periodic ? 3 : 10, per = 120, T0 = M.periodic ? -cyc * 0.5 : seq[2 * n].t, dt = cyc / per;
      var planted = { lead: { L: null, R: null }, follow: { L: null, R: null } }, prevFeet = null;
      var slide = 0, jump = 0, gapMin = 1e9, overSwing = 0, reach = 0, armReach = 0, kneeMax = 0, kneeMin = 1e9, bodyPen = 1e9, legPen = 1e9, zmpOut = 0, zmpOutT = null, outRoom = 0;
      var actMax = {}, comAcc = 0, nan = 0, gapWho = '', speedMax = 0, holdF = 0, imbMax = 0, fricMax = 0, prevHip = null; outRoom = -1e9;
      for (var q = 0; q <= cycles * per; q++) {
        var t = T0 + q * dt, P = DM.pose(M, t), K = P.K, J = P.J;
        ['lead', 'follow'].forEach(function (who) {
          ['L', 'R'].forEach(function (ft) {
            var f = K[who].feet[ft];
            if (!isFinite(f.p[0]) || !isFinite(f.p[2])) nan++;
            if (f.planted && f.p[2] < 1e-6 && K[who].w[ft] > 0.3) {
              var key = planted[who][ft];
              if (key && key.landT === f.landT) slide = Math.max(slide, d2(key.p, f.p));
              planted[who][ft] = { p: f.p.slice(), landT: f.landT };
            } else planted[who][ft] = null;
            if (prevFeet && prevHip) {   // the foot's speed against its own hip (what the leg's muscles make), the pelvis's turn taken out
              var hp = J[who]['hip' + ft], hq = prevHip[who][ft], om = (K[who].h - prevHip[who].h) / (dt * sec), rx = f.p[0] - hp[0], ry = f.p[1] - hp[1];
              var vx = (f.p[0] - prevFeet[who][ft][0]) / (dt * sec) - (hp[0] - hq[0]) / (dt * sec) + om * ry, vy = (f.p[1] - prevFeet[who][ft][1]) / (dt * sec) - (hp[1] - hq[1]) / (dt * sec) - om * rx, vz = (f.p[2] - prevFeet[who][ft][2] - hp[2] + hq[2]) / (dt * sec);
              speedMax = Math.max(speedMax, Math.hypot(vx, vy, vz));
            }
          });
          var ov = Math.max(J[who].overL, J[who].overR); if (K[who].feet.L.planted && K[who].feet.R.planted) reach = Math.max(reach, ov); else reach = Math.max(reach, K[who].feet.L.planted ? J[who].overL : J[who].overR);
          armReach = Math.max(armReach, J[who].armOverL, J[who].armOverR);
          ['L', 'R'].forEach(function (s_) { var ka = kneeAngle(J[who]['hip' + s_], J[who]['knee' + s_], J[who]['ankle' + s_]); kneeMax = Math.max(kneeMax, ka); kneeMin = Math.min(kneeMin, ka); });
          var A = P.A[who]; for (var nm in A) { actMax[nm] = Math.max(actMax[nm] || 0, A[nm]); if (!isFinite(A[nm])) nan++; }
          // centre of pressure under the feet: the ZMP inside the support polygon of the feet on the floor
          var pts = [], b = B[who];
          ['L', 'R'].forEach(function (ft) { var f = K[who].feet[ft]; if (!f.planted || K[who].w[ft] < 0.02) return;
            // the part of the sole on the floor: the whole foot when flat, shrinking to the ball and toes as the heel rises
            // (to the heel as the toes lift), on the floor's plane
            var dir = [Math.cos(f.yaw), Math.sin(f.yaw)], lf = [-dir[1], dir[0]], hw = 0.45 * b.footW, L = b.foot, sm = function (x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
            var heel = -b.ballAt * L * 0.95, toe = b.toeLen * L * 0.9, rear = heel + (0 - heel) * sm(f.alpha / (4 * DEG)), front = toe + (heel * 0.6 - toe) * sm(-f.alpha / (6 * DEG));
            var at = function (x, y) { return [f.p[0] + dir[0] * x + lf[0] * y, f.p[1] + dir[1] * x + lf[1] * y]; };
            pts.push(at(rear, hw), at(rear, -hw), at(front, hw * 0.8), at(front, -hw * 0.8)); });
          if (pts.length && K[who].zmp) { var o = inHull(K[who].zmp, pts, 0.0); if (o > zmpOut) { zmpOut = o; zmpOutT = t; } }
          if (K[who].acc) comAcc = Math.max(comAcc, Math.hypot(K[who].acc[0], K[who].acc[1], K[who].acc[2]));
          if (K[who].hold) holdF = Math.max(holdF, Math.hypot(K[who].hold[0], K[who].hold[1]));
          if (K[who].grf && K[who].grf[2] > 0.3 * b.mass * 9.81) fricMax = Math.max(fricMax, Math.hypot(K[who].grf[0], K[who].grf[1]) / K[who].grf[2]);
          if (!M.periodic) ['L', 'R'].forEach(function (ft) { var f = K[who].feet[ft]; outRoom = Math.max(outRoom, Math.abs(f.p[0]) - 2.5, Math.abs(f.p[1]) - 2.5); });
        });
        // feet against feet: every pair near the floor
        var all = [];
        ['lead', 'follow'].forEach(function (who) { ['L', 'R'].forEach(function (ft) { var f = K[who].feet[ft]; all.push({ who: who, ft: ft, f: f, cap: DM.footCapsule([f.p[0], f.p[1]], f.yaw, B[who]) }); }); });
        for (var a = 0; a < 4; a++) for (var c = a + 1; c < 4; c++) {
          var A1 = all[a], A2 = all[c]; if (A1.f.p[2] > 0.035 && A2.f.p[2] > 0.035) continue;
          var g = DM.capGap(A1.cap, A2.cap);
          if (g < gapMin) { gapMin = g; gapWho = A1.who + ' ' + A1.ft + (A1.f.planted ? '' : ' (air)') + ' / ' + A2.who + ' ' + A2.ft + (A2.f.planted ? '' : ' (air)') + ' at t=' + t.toFixed(2); }
        }
        // bodies: torso against torso, legs against legs
        var tl = J.lead, tf = J.follow;
        bodyPen = Math.min(bodyPen, segDist3(tl.pelvis, tl.chest, tf.pelvis, tf.chest) - 0.115 - 0.105);
        // legs as tapered shapes: thigh 8.5 → 5.2 cm radius (his), 8 → 4.8 (hers); shank 5 → 3.5 / 4.6 → 3.2; sampled along each segment
        var limb = function (J_, s_, who_) { var m = who_ === 'lead'; return [[J_['hip' + s_], J_['knee' + s_], m ? 0.085 : 0.08, m ? 0.052 : 0.048], [J_['knee' + s_], J_['ankle' + s_], m ? 0.05 : 0.046, m ? 0.035 : 0.032]]; };
        ['L', 'R'].forEach(function (s1) { ['L', 'R'].forEach(function (s2) { limb(tl, s1, 'lead').forEach(function (A_) { limb(tf, s2, 'follow').forEach(function (B_) {
          for (var a_ = 0; a_ <= 8; a_++) for (var b_ = 0; b_ <= 8; b_++) { var u_ = a_ / 8, v_ = b_ / 8, P_ = [A_[0][0] + (A_[1][0] - A_[0][0]) * u_, A_[0][1] + (A_[1][1] - A_[0][1]) * u_, A_[0][2] + (A_[1][2] - A_[0][2]) * u_], Q_ = [B_[0][0] + (B_[1][0] - B_[0][0]) * v_, B_[0][1] + (B_[1][1] - B_[0][1]) * v_, B_[0][2] + (B_[1][2] - B_[0][2]) * v_];
            legPen = Math.min(legPen, Math.hypot(P_[0] - Q_[0], P_[1] - Q_[1], P_[2] - Q_[2]) - (A_[2] + (A_[3] - A_[2]) * u_) - (B_[2] + (B_[3] - B_[2]) * v_)); }
        }); }); }); });
        prevFeet = { lead: { L: K.lead.feet.L.p.slice(), R: K.lead.feet.R.p.slice() }, follow: { L: K.follow.feet.L.p.slice(), R: K.follow.feet.R.p.slice() } };
        prevHip = { lead: { L: J.lead.hipL.slice(), R: J.lead.hipR.slice(), h: K.lead.h }, follow: { L: J.follow.hipL.slice(), R: J.follow.hipR.slice(), h: K.follow.h } };
        if (P.holdImbalance !== undefined) imbMax = Math.max(imbMax, P.holdImbalance);
      }
      check(nan === 0, 'no undefined numbers', nan + ' NaN');
      check(slide < 1e-6, 'planted feet never slide', 'max slide ' + (slide * 1000).toFixed(2) + ' mm');
      check(speedMax < 10, 'a foot moves no faster than 10 m/s against its own hip (brisk walking ~4, sprinting ~15)', 'max ' + speedMax.toFixed(2) + ' m/s');
      check(gapMin > -0.004, 'no foot overlaps another', 'min gap ' + (gapMin * 100).toFixed(1) + ' cm: ' + gapWho);
      check(reach < 0.002, 'planted legs reach their feet', 'max overreach ' + (reach * 100).toFixed(1) + ' cm');
      check(armReach < 0.01, 'arms reach the hold', 'max overreach ' + (armReach * 100).toFixed(1) + ' cm');
      check(kneeMin > -1 && kneeMax < 75, 'knees bend 0–75°', kneeMin.toFixed(0) + '–' + kneeMax.toFixed(0) + '°');
      check(bodyPen > -0.04, 'the bodies don\'t pass through each other (torsos)', 'min ' + (bodyPen * 100).toFixed(1) + ' cm');
      check(legPen > -0.03, 'legs at most touch the partner\'s legs', 'min ' + (legPen * 100).toFixed(1) + ' cm');
      check(zmpOut < 0.01, 'the centre of pressure is under the feet on the floor', 'max ' + (zmpOut * 100).toFixed(1) + ' cm outside at t=' + (zmpOutT === null ? '-' : zmpOutT.toFixed(2)));
      check(fricMax < 0.6, 'the floor\'s sideways push stays within friction (bare feet on wood, μ taken as 0.6)', 'max ' + fricMax.toFixed(2));
      check(holdF < 300, 'the hold carries no more than 300 N (about 0.4 of his weight)', 'max ' + holdF.toFixed(0) + ' N');
      check(imbMax < 0.03 * (B.lead.mass + B.follow.mass) * 9.81, 'the two pulls through the hold cancel (Newton\'s third law, within 3% of the couple\'s weight)', 'max mismatch ' + imbMax.toFixed(0) + ' N');
      if (!M.periodic) check(outRoom < 0, 'the couple stays on the floor', 'max ' + outRoom.toFixed(2) + ' m out');
      var top = Object.keys(actMax).sort(function (a, b) { return actMax[b] - actMax[a]; }).slice(0, 6).map(function (k) { return k + ' ' + (actMax[k] * 100).toFixed(0) + '%'; });
      console.log('  · steps ' + minLen.toFixed(2) + '–' + maxLen.toFixed(2) + ' m · hold flex ≤ ' + (holdMax * 100).toFixed(1) + ' cm · feet gap ≥ ' + (gapMin * 100).toFixed(1) + ' cm · knee ' + kneeMin.toFixed(0) + '–' + kneeMax.toFixed(0) + '° · CoM accel ≤ ' + comAcc.toFixed(1) + ' m/s² · CoP outside ≤ ' + (zmpOut * 100).toFixed(1) + ' cm · hold ≤ ' + holdF.toFixed(0) + ' N (mismatch ' + imbMax.toFixed(0) + ') · friction ≤ ' + fricMax.toFixed(2) + ' · foot vs hip ≤ ' + speedMax.toFixed(1) + ' m/s');
      console.log('  · busiest muscles: ' + top.join(', '));
    });
  });
});
console.log('\n' + (fails ? fails + ' check(s) failed' : 'all checks passed'));
process.exit(fails ? 1 : 0);
