/* Draft engine: shared by the web app (in Web Workers) and by the offline simulations. No dependencies. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.DraftEngine = factory(); })(typeof self !== 'undefined' ? self : this, function () {
'use strict';
function b64(s) { if (typeof Buffer !== 'undefined') return new Int8Array(Buffer.from(s, 'base64')); const b = atob(s), a = new Int8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i) << 24 >> 24; return a; }
function rngOf(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function create(model, opts) {
  const E = model.entries, N = E.length, KS = Float32Array.from(b64(model.ks)); for (let i = 0; i < N; i++) for (let j = i; j < N; j++) { const v = (KS[i * N + j] - KS[j * N + i]) / 2; KS[i * N + j] = v; KS[j * N + i] = -v; } const Q = model.q, TW = model.tw;
  const price = Float64Array.from(E, (e) => (opts && opts.prices && opts.prices[e.n] !== undefined) ? opts.prices[e.n] : e.p);
  const T = Float64Array.from(E, (e) => e.T), pop = Float64Array.from(E, (e) => e.pop), num = Int32Array.from(E, (e) => e.num), spe = Float64Array.from(E, (e) => e.bs[5]), mega = Uint8Array.from(E, (e) => e.m), bulk = Float64Array.from(E, (e) => e.bulk);
  const byP = Array.from({ length: N }, (_, i) => i).sort((a, b) => price[a] - price[b]); const start = new Int32Array(80); { let k = 0; for (let p = 0; p < 80; p++) { while (k < N && price[byP[k]] < p) k++; start[p] = k; } }
  const TY = {}; let tn = 0; const tmask = Int32Array.from(E, (e) => e.ty.reduce((a, t) => a | (1 << (TY[t] !== undefined ? TY[t] : (TY[t] = tn++))), 0));
  const FL = ['fo', 'redir', 'tw', 'trm', 'icy', 'intim', 'prank', 'pblock', 'ef', 'gg', 'setup', 'wg', 'sleep', 'veil', 'screens', 'prio', 'phys']; const bit = {}; FL.forEach((f, i) => bit[f] = 1 << i);
  const fl = Int32Array.from(E, (e) => FL.reduce((a, f) => a | (e.f[f] ? bit[f] : 0), 0));
  const WB = { sun: 1, rain: 2, sand: 4, snow: 8 }; const wea = Uint8Array.from(E, (e) => WB[e.wea] || 0), wu = Uint8Array.from(E, (e) => (e.wu || []).reduce((a, w) => a | (WB[w] || 0), 0)); const terr = Uint8Array.from(E, (e) => ({ grassy: 1, electric: 2, psychic: 4, misty: 8 })[e.terr] || 0);
  const iD = E.findIndex((e) => e.n === 'Dondozo'), iT = E.findIndex((e) => e.n === 'Tatsugiri');
  const pc = (x) => { x = x - ((x >> 1) & 0x55555555); x = (x & 0x33333333) + ((x >> 2) & 0x33333333); return (((x + (x >> 4)) & 0x0F0F0F0F) * 0x01010101) >> 24; };
  const W = (k) => TW[k] || 0; const w = {}; ['fakeout1', 'fakeout2', 'tailwind', 'prankTW', 'trickroom', 'TR+slow', 'redirect', 'redirect+setup', 'intimidate', 'weather+abuser', 'weather_orphan', 'weather_clash', 'psyterrain+EF', 'psyterrain+prio', 'commander', 'nomega', 'twomega', 'typeoverlap', 'allphys', 'allspec', 'pblock', 'veil', 'avgspeed', 'speedspread', 'bulk', 'icy', 'screens', 'grassy+glide', 'sleep', 'wideguard'].forEach((k) => w[k] = W(k));
  // team synergy of the 4 brought (same features the simulations were fitted on)
  function phi(a, b, c, d) {
    const or = fl[a] | fl[b] | fl[c] | fl[d]; let v = 0; const cnt = (f) => ((fl[a] & f) ? 1 : 0) + ((fl[b] & f) ? 1 : 0) + ((fl[c] & f) ? 1 : 0) + ((fl[d] & f) ? 1 : 0);
    const nf = cnt(bit.fo); if (nf >= 1) v += w.fakeout1; if (nf >= 2) v += w.fakeout2; if (or & bit.tw) v += w.tailwind;
    const pt = bit.prank | bit.tw; if ((fl[a] & pt) === pt || (fl[b] & pt) === pt || (fl[c] & pt) === pt || (fl[d] & pt) === pt) v += w.prankTW;
    const sa = spe[a], sb = spe[b], sc = spe[c], sd = spe[d], slow = (sa <= 65) + (sb <= 65) + (sc <= 65) + (sd <= 65); if (or & bit.trm) { v += w.trickroom; if (slow >= 2) v += w['TR+slow'] * slow / 4; }
    if (or & bit.redir) { v += w.redirect; if (or & bit.setup) v += w['redirect+setup']; } if (or & bit.intim) v += w.intimidate;
    const wa = wea[a] | wea[b] | wea[c] | wea[d]; for (const x of [a, b, c, d]) if (wu[x]) v += (wu[x] & wa) ? w['weather+abuser'] : w.weather_orphan; if (pc(wa) > 1) v += w.weather_clash;
    if ((terr[a] | terr[b] | terr[c] | terr[d]) & 4) v += w['psyterrain+EF'] * cnt(bit.ef) + w['psyterrain+prio'] * cnt(bit.prio); if ((terr[a] | terr[b] | terr[c] | terr[d]) & 1) v += w['grassy+glide'] * cnt(bit.gg);
    if ((a === iD || b === iD || c === iD || d === iD) && (a === iT || b === iT || c === iT || d === iT)) v += w.commander;
    const m = mega[a] + mega[b] + mega[c] + mega[d]; if (m === 0) v += w.nomega; else if (m >= 2) v += w.twomega;
    v += w.typeoverlap * (pc(tmask[a] & tmask[b]) + pc(tmask[a] & tmask[c]) + pc(tmask[a] & tmask[d]) + pc(tmask[b] & tmask[c]) + pc(tmask[b] & tmask[d]) + pc(tmask[c] & tmask[d]));
    const p = cnt(bit.phys); if (p === 4) v += w.allphys; else if (p === 0) v += w.allspec; if (or & bit.pblock) v += w.pblock; if (or & bit.veil) v += w.veil; if (or & bit.icy) v += w.icy; if (or & bit.sleep) v += w.sleep; if (or & bit.wg) v += w.wideguard;
    const mu = (sa + sb + sc + sd) / 4; v += w.avgspeed * (mu - 80) / 30 + w.speedspread * Math.sqrt(((sa - mu) ** 2 + (sb - mu) ** 2 + (sc - mu) ** 2 + (sd - mu) ** 2) / 4) / 30 + w.bulk * (bulk[a] + bulk[b] + bulk[c] + bulk[d]) / 4;
    return v;
  }
  // SOFT: how sharply coaches bring their best 4. SCALE: brings the odds in line with 4,621 real draft-league games.
  const SOFT = 5, SCALE = .8;
  const MAX = 14; const uA = new Float64Array(MAX), uB = new Float64Array(MAX), wA = new Float64Array(MAX), wB = new Float64Array(MAX), tA = new Float64Array(MAX), tB = new Float64Array(MAX), oA = new Int32Array(MAX), oB = new Int32Array(MAX);
  // pick the 6 to register (distinct species) by usefulness u, then softly choose the 4 to bring; writes bring weights, returns synergy value
  function bring(R, n, u, wt, ord) {
    let k = 0; for (let i = 0; i < n; i++) { let j = k++; while (j > 0 && u[ord[j - 1]] < u[i]) { ord[j] = ord[j - 1]; j--; } ord[j] = i; }
    let s = 0; const six = bring.six; let mg = 0; for (let x = 0; x < n && s < 6; x++) { const i = ord[x]; let dup = false; for (let y = 0; y < s; y++) if (num[R[six[y]]] === num[R[i]]) dup = true; if (dup) continue; if (mega[R[i]]) { if (mg >= 3) continue; mg++; } six[s++] = i; }
    for (let i = 0; i < n; i++) wt[i] = 0; if (s < 4) { for (let i = 0; i < s; i++) wt[six[i]] = 1; return -0.6 * (4 - s); }
    let zmax = -1e9, c = 0; const zs = bring.zs, ps = bring.ps, C = bring.C;
    for (let a = 0; a < s; a++) for (let b = a + 1; b < s; b++) for (let d = b + 1; d < s; d++) for (let e = d + 1; e < s; e++) { const p = phi(R[six[a]], R[six[b]], R[six[d]], R[six[e]]); const z = u[six[a]] + u[six[b]] + u[six[d]] + u[six[e]] + p; zs[c] = z; ps[c] = p; C[c * 4] = six[a]; C[c * 4 + 1] = six[b]; C[c * 4 + 2] = six[d]; C[c * 4 + 3] = six[e]; if (z > zmax) zmax = z; c++; }
    let tot = 0, ph = 0; for (let x = 0; x < c; x++) { const q = Math.exp((zs[x] - zmax) * SOFT); zs[x] = q; tot += q; } for (let x = 0; x < c; x++) { const q = zs[x] / tot; ph += q * ps[x]; wt[C[x * 4]] += q; wt[C[x * 4 + 1]] += q; wt[C[x * 4 + 2]] += q; wt[C[x * 4 + 3]] += q; }
    if (s < 6) ph -= .25 * (6 - s); return ph;
  }
  bring.six = new Int32Array(6); bring.zs = new Float64Array(15); bring.ps = new Float64Array(15); bring.C = new Int32Array(60);
  // log-odds that roster A beats roster B in one game, both sides prepping for each other
  function versus(A, nA, B, nB, out) {
    // simultaneous, damped best responses: symmetric by construction, so versus(A,B) = -versus(B,A)
    for (let i = 0; i < nA; i++) uA[i] = T[A[i]]; for (let j = 0; j < nB; j++) uB[j] = T[B[j]]; let pa = bring(A, nA, uA, wA, oA), pb = bring(B, nB, uB, wB, oB);
    for (let it = 1; it <= 3; it++) {
      for (let i = 0; i < nA; i++) { let s = 0; const r = A[i] * N; for (let j = 0; j < nB; j++) s += wB[j] * KS[r + B[j]]; uA[i] = T[A[i]] + s * Q; }
      for (let j = 0; j < nB; j++) { let s = 0; const r = B[j] * N; for (let i = 0; i < nA; i++) s += wA[i] * KS[r + A[i]]; uB[j] = T[B[j]] + s * Q; }
      const g = it === 1 ? .7 : .4; const qa = bring(A, nA, uA, tA, oA), qb = bring(B, nB, uB, tB, oB); pa += g * (qa - pa); pb += g * (qb - pb); for (let i = 0; i < nA; i++) wA[i] += g * (tA[i] - wA[i]); for (let j = 0; j < nB; j++) wB[j] += g * (tB[j] - wB[j]);
    }
    let z = pa - pb; for (let i = 0; i < nA; i++) { const r = A[i] * N; let s = 0; for (let j = 0; j < nB; j++) s += wB[j] * KS[r + B[j]]; z += wA[i] * (T[A[i]] + s * Q); } for (let j = 0; j < nB; j++) z -= wB[j] * T[B[j]]; z *= SCALE;
    if (out) { out.wA = Array.from(wA.subarray(0, nA)); out.wB = Array.from(wB.subarray(0, nB)); } return z;
  }
  const sig = (z) => 1 / (1 + Math.exp(-z)), bo3 = (p) => p * p * (3 - 2 * p);
  const minCostTable = (avail, need) => { let s = 0, k = 0; for (let p = 1; p <= 40 && k < need; p++) { const c = Math.min(avail[p] || 0, need - k); s += c * p; k += c; } return k < need ? 1e9 : s; };

  // --- drafting -------------------------------------------------------------------------------------------
  const PROF = [.172, .194, .22, .248, .278, .305, .325, .37, .49, .60, 1], SDP = [1.4, 1.9, 2.3, 2.7, 3.3, 3.7, 3.6, 3.4, 3.2, 3.0, 3.0];
  const cfgD = Object.assign({ kPop: 4.5, kT: 2, temp: 1.1, mg: 1.1 }, (opts && opts.opp) || {});
  function snake(n, rounds, manual) { const o = []; for (let r = 0; r < rounds; r++) for (let k = 0; k < n; k++) o.push(r % 2 ? n - 1 - k : k); return o; }
  // state: {n, me, order:[team per pick], picks:[entry or -1 for pass], budgets:[...], minP, maxP}
  function buildState(cfg) {
    const S = { n: cfg.n, me: cfg.me, minP: cfg.minP || 9, maxP: cfg.maxP || 11, taken: new Uint8Array(N), rost: [], left: new Float64Array(cfg.n), done: new Uint8Array(cfg.n), turn: 0, order: snake(cfg.n, cfg.maxP || 11), avail: new Int32Array(64), mg: new Float32Array(N), mw: 0, ag: [] };
    for (let t = 0; t < cfg.n; t++) { S.ag.push(new Int32Array(6)); S.rost.push([]); S.left[t] = cfg.budgets[t]; } if (cfg.banned) for (const b of cfg.banned) S.taken[b] = 1; for (let i = 0; i < N; i++) if (!S.taken[i]) S.avail[Math.max(1, Math.round(price[i]))]++;
    const roll = () => { while (S.turn < S.order.length) { const t = S.order[S.turn]; if (S.done[t] || S.rost[t].length >= S.maxP || (S.rost[t].length >= S.minP && S.left[t] < 1)) S.turn++; else break; } }; S.roll = roll; roll();
    for (const p of cfg.picks || []) { if (p.u !== undefined && !p.extra) S.turn = p.u; const t = p.t !== undefined ? p.t : S.order[S.turn]; if (p.e >= 0 && !S.taken[p.e]) take(S, t, p.e); else if (p.e === -2) S.done[t] = 1; if (!p.extra) S.turn++; roll(); } return S;
  }
  // can team t afford entry i and still reach the minimum roster size?
  function reserve(S, t) { const need = Math.max(0, S.minP - S.rost[t].length - 1); let s = 0, k = 0; for (let p = 1; p < 64 && k < need; p++) { const c = Math.min(S.avail[p], need - k); s += c * p; k += c; } return s; }
  function legal(S, t, i, res) { return !S.taken[i] && price[i] <= S.left[t] - res + 1e-9; }
  // ag: [flags, weather set, weather used, terrain, types, megas]; mg: running matchup score of every entry against the other coaches' rosters
  function take(S, t, i) { const R = S.rost[t]; if (t !== S.me && S.me >= 0) { const c = 1 / (1 + R.length * .25); const mg = S.mg; for (let k = 0, r = i; k < N; k++, r += N) mg[k] += c * KS[r]; S.mw += c; } R.push(i); S.left[t] -= price[i]; S.taken[i] = 1; S.avail[Math.max(1, Math.round(price[i]))]--; const g = S.ag[t]; g[0] |= fl[i]; g[1] |= wea[i]; g[2] |= wu[i]; g[3] |= terr[i]; g[4] |= tmask[i]; g[5] += mega[i]; }
  function synFast(g, R, i) { const n = num[i]; for (let k = 0; k < R.length; k++) if (num[R[k]] === n) return -.5; const f = fl[i], o = g[0]; let v = 0; if (wu[i] & g[1]) v += .8 * w['weather+abuser']; if (wea[i] & g[2]) v += .8 * w['weather+abuser']; if (wea[i] && g[1] && !(wea[i] & g[1])) v -= .02; if ((f & bit.fo) && !(o & bit.fo)) v += .02; if ((f & (bit.tw | bit.trm)) && !(o & (bit.tw | bit.trm))) v += .03; if ((f & bit.redir) && !(o & bit.redir)) v += .03; if ((f & bit.intim) && !(o & bit.intim)) v += .02; return v + .35 * w.typeoverlap * pc(tmask[i] & g[4]); }
  const util = new Float64Array(N), cid = new Int32Array(N);
  function synGain(R, i) { let v = 0, fo = 0, sc = 0, rd = 0, it = 0, mg = 0; const n = R.length, tm = tmask[i]; for (let k = 0; k < n; k++) { const j = R[k]; if (num[j] === num[i]) return -.5; const f = fl[j]; if (f & bit.fo) fo = 1; if (f & (bit.tw | bit.trm)) sc = 1; if (f & bit.redir) rd = 1; if (f & bit.intim) it = 1; mg += mega[j]; if (wu[i] && (wu[i] & wea[j])) v += w['weather+abuser'] * .8; if (wu[j] && (wu[j] & wea[i])) v += w['weather+abuser'] * .8; if (wea[i] && wea[j] && wea[i] !== wea[j]) v -= .02; if ((i === iD && j === iT) || (i === iT && j === iD)) v += w.commander; if ((terr[j] & 4) && (fl[i] & bit.ef)) v += w['psyterrain+EF']; if ((terr[i] & 4) && (f & bit.ef)) v += w['psyterrain+EF']; v += .35 * w.typeoverlap * pc(tm & tmask[j]); }
    const f = fl[i]; if (!fo && (f & bit.fo)) v += .02; if (!sc && (f & (bit.tw | bit.trm))) v += .03; if (!rd && (f & bit.redir)) v += .03; if (!it && (f & bit.intim)) v += .02; if (mega[i]) v += mg === 0 ? .06 : mg === 1 ? .0 : mg === 2 ? -.07 : -.2; else if (n >= 6 && mg === 0) v -= .02; return v; }
  function matchGain(S, t, i) { if (t === S.me) return S.mw > 0 ? 4 * S.mg[i] * Q / S.mw * Math.min(1, S.mw / 6) : 0; let s = 0, m = 0; const r = i * N; for (let o = 0; o < S.n; o++) if (o !== t) { const R = S.rost[o]; for (let k = 0; k < R.length; k++) { const c = 1 / (1 + k * .25); s += KS[r + R[k]] * c; m += c; } } return m > 0 ? 4 * s * Q / m * Math.min(1, m / 6) : 0; }
  // Simulated coaches follow real drafts: AD.w[i][k] = how readily entry i is taken as a coach's (k+1)th pick, AD.b = the same by price alone
  const AD = model.ad, ADW = new Float64Array(N * 10), RM = [18.59, 17.31, 15.95, 14.41, 12.48, 10.03, 7.19, 5.68, 4.92, 4.13], RV = [1.49, 3.5, 5.29, 7.17, 10.61, 13.51, 10.88, 10.78, 9.2, 10.01], MF = [[1, 2.2, 3, 3], [1, .28, 1, 1], [1, .1, .22, .22], [1, .03, .03, .03]];
  if (AD) for (let i = 0; i < N; i++) { const p0 = E[i].p, p1 = price[i]; for (let k = 0; k < 10; k++) { let x = AD.w[i][k]; if (p1 !== p0) { const f = (p) => AD.b[Math.max(1, Math.min(25, Math.round(p)))][k] + 1; x = Math.max(x, AD.b[Math.round(p0)][k]) * f(p1) / f(p0); } ADW[i * 10 + k] = x * 1e-4 + 1e-6; } }
  function oppPick(S, t, rng) {
    const R = S.rost[t], k = R.length, left = S.left[t], res = reserve(S, t), cap = left - res; if (k >= S.minP && (left < 1 || rng() < OPP.stop)) return -1;
    const q = Math.min(k, 9), g = S.ag[t]; let m = 0, v = 0; const end = Math.max(q + 1, Math.min(10, S.minP)); for (let j = q; j < end; j++) { m += RM[j]; v += RV[j]; }
    const lam = Math.max(-.6, Math.min(.8, (m - left) / v)) * OPP.tilt, mf = MF[Math.min(3, g[5])][Math.min(3, k)]; let c = 0, tot = 0, last = -1;
    for (let x = 0; x < N; x++) { const i = byP[x], p = price[i]; if (p > cap) break; if (S.taken[i]) continue; let u = ADW[i * 10 + q] * Math.exp(-lam * (p - RM[q]) + OPP.kS * synFast(g, R, i)); if (mega[i]) u *= OPP.oneMega && g[5] ? 0 : mf; util[c] = u; cid[c++] = i; tot += u; }
    if (!c) return -1; let r = rng() * tot; for (let x = 0; x < c; x++) { last = cid[x]; r -= util[x]; if (r <= 0) return last; } return last;
  }
  // one pick for a simulated coach
  function autoPick(S, t, rng, pol) {
    if (!pol.shape && AD && !pol.old) return oppPick(S, t, rng);
    const k = S.rost[t].length; const res = reserve(S, t); if (k >= S.minP) { // optional 10th/11th pick: take something useful if affordable
      if (S.left[t] < 1 || (pol.stop && rng() < pol.stop)) return -1; }
    const slots = S.maxP - k, left = S.left[t]; let tgt, sd; const cheap = Math.max(1, S.minP - k - 1);
    if (pol.shape) { tgt = Math.max(1, (left - cheap) * pol.shape); sd = 2.2 + pol.shape * 4; if (S.minP - k <= 1) { tgt = left / Math.max(1, S.maxP - k > 1 && left > 4 ? 1.6 : 1); sd = 4; } } else { tgt = Math.max(1, left * PROF[Math.min(k, 10)]); sd = SDP[Math.min(k, 10)]; if (k >= 7) tgt = Math.max(tgt, left / Math.max(1, Math.min(slots, 3))); }
    const R = S.rost[t], cap = left - res, g = S.ag[t], isMe = t === S.me && pol.kM > 0, mb = pol.mg ? pol.mg * (g[5] === 0 ? .5 + .22 * k : g[5] === 1 ? .05 + .12 * k : g[5] === 2 ? -.9 : -2.4) : 0;
    let lo = Math.max(0, Math.floor(Math.min(tgt, cap) - 2.6 * sd)), hi = Math.min(cap, tgt + 2.6 * sd); let mx = -1e9, c = 0; const kS = pol.kS, kP = pol.kPop, kT = pol.kT, mgs = isMe && S.mw > 0 ? pol.kM * 4 * Q / S.mw * Math.min(1, S.mw / 6) : 0;
    for (let x = start[Math.min(79, lo)]; x < N; x++) { const i = byP[x], p = price[i]; if (p > hi) break; if (S.taken[i]) continue; const d = (p - tgt) / sd; let u = -.5 * d * d + kP * pop[i] + kT * T[i] + kS * (isMe ? synGain(R, i) : synFast(g, R, i)); if (mb && mega[i]) u += mb; if (mgs) u += mgs * S.mg[i]; if (pol.th) u += pol.th[i]; util[c] = u; cid[c++] = i; if (u > mx) mx = u; }
    if (!c) { for (let x = N - 1; x >= 0; x--) { const i = byP[x]; if (!S.taken[i] && price[i] <= cap) return i; } return -1; }
    if (pol.temp <= 0) { let b = 0; for (let x = 1; x < c; x++) if (util[x] > util[b]) b = x; return cid[b]; }
    let tot = 0; const cut = mx - 9 * pol.temp; for (let x = 0; x < c; x++) { if (util[x] > cut) { util[x] = Math.exp((util[x] - mx) / pol.temp); tot += util[x]; } else util[x] = 0; } let r = rng() * tot; let last = -1; for (let x = 0; x < c; x++) if (util[x] > 0) { last = cid[x]; r -= util[x]; if (r <= 0) return last; } return last;
  }
  const OPP = { kPop: cfgD.kPop, kT: cfgD.kT, kS: 2, kM: 0, temp: cfgD.temp, mg: cfgD.mg, stop: .25, tilt: 1 };
  const SHAPES = [.17, .21, .26, .32, .40];
  const myPol = (shape) => ({ shape, kPop: 0, kT: 26, kS: 22, kM: 22, temp: .35, stop: 0 });
  function cloneState(S) { return { n: S.n, me: S.me, minP: S.minP, maxP: S.maxP, taken: S.taken.slice(), rost: S.rost.map((r) => r.slice()), left: S.left.slice(), done: S.done.slice(), turn: S.turn, order: S.order, avail: S.avail.slice(), mg: S.mg.slice(), mw: S.mw, ag: S.ag.map((a) => a.slice()) }; }
  function finish(S, rng, mine, untilMe) { while (S.turn < S.order.length) { const t = S.order[S.turn]; if (untilMe && t === S.me) return; if (!S.done[t] && S.rost[t].length < S.maxP) { const i = autoPick(S, t, rng, t === S.me ? mine : OPP); if (i >= 0) take(S, t, i); else if (S.rost[t].length >= S.minP) S.done[t] = 1; } S.turn++; } }
  function score(S) { const A = S.rost[S.me]; let s = 0, m = 0; for (let o = 0; o < S.n; o++) if (o !== S.me) { s += bo3(sig(versus(A, A.length, S.rost[o], S.rost[o].length))); m++; } return s / m; }
  function candidates(S, limit) { const t = S.me, res = reserve(S, t), cap = S.left[t] - res, R = S.rost[t], L = []; const k = R.length; const lam = .012 * 1.0; for (let i = 0; i < N; i++) { if (S.taken[i] || price[i] > cap) continue; const v = T[i] + synGain(R, i) + matchGain(S, t, i); L.push([i, v - lam * price[i], v]); }
    const by = L.slice().sort((a, b) => b[1] - a[1]), abs = L.slice().sort((a, b) => b[2] - a[2]); const out = new Set(); const pushTier = (lo, hi, m) => { let c = 0; for (const x of by) if (price[x[0]] >= lo && price[x[0]] <= hi) { out.add(x[0]); if (++c >= m) break; } };
    const q = Math.max(2, Math.round(limit / 7)); pushTier(17, 99, q + 1); pushTier(14, 16, q); pushTier(10, 13, q); pushTier(6, 9, q); pushTier(3, 5, q); pushTier(1, 2, Math.max(1, q - 1)); for (const x of abs) { if (out.size >= limit) break; out.add(x[0]); } for (const x of by) { if (out.size >= limit) break; out.add(x[0]); } return [...out].slice(0, limit); }
  // Evaluate candidates by rollouts; adds to accumulators so it can be called repeatedly (workers / progressive refinement)
  function rollouts(S0, cands, reps, seed, acc) {
    acc = acc || {}; for (let r = 0; r < reps; r++) { const sh = SHAPES[(seed + r) % SHAPES.length]; const s1 = (seed * 7919 + r * 104729) | 0; for (const c of cands) { const S = cloneState(S0), rng = rngOf(s1); if (c >= 0) take(S, S.me, c); else S.done[S.me] = 1; S.turn++; finish(S, rng, myPol(sh)); const v = score(S); const a = acc[c] || (acc[c] = { n: 0, s: 0, ss: 0, sh: {} }); a.n++; a.s += v; a.ss += v * v; const q = a.sh[sh] || (a.sh[sh] = [0, 0]); q[0]++; q[1] += v; } } return acc; }
  // Two-pick plans: take j now, then i at my next turn if it is still there. A pick that can wait gains nothing from being taken first.
  function pairs(S0, L, reps, seed, acc) {
    acc = acc || {}; for (let r = 0; r < reps; r++) { const sh = SHAPES[(seed + r) % SHAPES.length], s1 = (seed * 7919 + r * 104729) | 0; for (const j of L) for (const i of L) { if (i === j || num[i] === num[j]) continue; const S = cloneState(S0), rng = rngOf(s1); take(S, S.me, j); S.turn++; finish(S, rng, null, true); if (S.turn < S.order.length && !S.done[S.me] && S.rost[S.me].length < S.maxP && legal(S, S.me, i, reserve(S, S.me))) { take(S, S.me, i); S.turn++; } finish(S, rng, myPol(sh)); const v = score(S), k = j * 1000 + i, a = acc[k] || (acc[k] = [0, 0, 0, 0]), h = 2 * ((r / SHAPES.length | 0) % 2); a[h]++; a[h + 1] += v; } } return acc; }
  // Full-draft search: after taking j, look for the best plan for every pick that is left, not just the next one.
  // A plan is a preference for each Pokemon plus a spending pattern. Each round tries many plans against the same drafts, keeps the best and searches around them.
  // The finished plan is then valued on fresh drafts it was not tuned on.
  function gauss(rng) { return Math.sqrt(-2 * Math.log(rng() + 1e-12)) * Math.cos(6.283185307 * rng()); }
  function deep(S0, j, o) {
    const rng = rngOf(o.seed * 6007 + j), S1 = cloneState(S0); if (j >= 0) take(S1, S1.me, j); else S1.done[S1.me] = 1; S1.turn++; const R = S1.rost[S1.me], left = S1.left[S1.me];
    const L = []; for (let i = 0; i < N; i++) if (!S1.taken[i] && price[i] <= left && !R.some((k) => num[k] === num[i])) L.push([i, T[i] + synGain(R, i) + matchGain(S1, S1.me, i) - .012 * price[i]]); L.sort((a, b) => b[1] - a[1]); const V = L.slice(0, 80).map((x) => x[0]), n = V.length;
    const mu = new Float64Array(n), sd = new Float64Array(n).fill(2.2); let ms = .26, ss = .07; const P = o.pop || 32, el = Math.max(4, P >> 2), K = o.seeds || 6, IT = o.iters || 10; const th = new Float64Array(N);
    const play = (x, sh, seed) => { V.forEach((i, k) => { th[i] = x[k]; }); const S = cloneState(S1), pol = myPol(sh); pol.th = th; pol.temp = .15; finish(S, rngOf(seed), pol); return S; };
    let used = 0; for (let it = 0; it < IT; it++) { const pool = []; for (let m = 0; m < P; m++) { const x = new Float64Array(n); for (let k = 0; k < n; k++) x[k] = m === 0 ? mu[k] : mu[k] + sd[k] * gauss(rng); const sh = m === 0 ? ms : Math.max(.12, Math.min(.5, ms + ss * gauss(rng))); let v = 0; for (let q = 0; q < K; q++) v += score(play(x, sh, (o.seed * 7919 + it * 1009 + q * 104729) | 0)); used += K; pool.push([v / K, x, sh]); }
      pool.sort((a, b) => b[0] - a[0]); const E1 = pool.slice(0, el); for (let k = 0; k < n; k++) { const m = E1.reduce((s, e) => s + e[1][k], 0) / el, d = Math.sqrt(E1.reduce((s, e) => s + (e[1][k] - m) ** 2, 0) / el); mu[k] = .3 * mu[k] + .7 * m; sd[k] = Math.max(.35, .3 * sd[k] + .7 * d); } ms = .3 * ms + .7 * E1.reduce((s, e) => s + e[2], 0) / el; ss = Math.max(.015, .3 * ss + .7 * Math.sqrt(E1.reduce((s, e) => s + (e[2] - ms) ** 2, 0) / el)); }
    let s = 0, s2 = 0; const F = o.evals || 40, seen = {}, base = R.length; for (let q = 0; q < F; q++) { const S = play(mu, ms, (o.seed * 15485863 + q * 32452843 + 77) | 0), v = score(S); s += v; s2 += v * v; S.rost[S.me].slice(base).forEach((i, k) => { const y = seen[i] || (seen[i] = [0, 0]); y[0]++; y[1] += k; }); }
    return { j, n: F, s, s2, used: used + F, seen }; }
  // j's value with its best follow-up: the follow-up is chosen on one half of the drafts and valued on the other, so luck does not inflate it
  function planValue(acc, L) { const o = {}; for (const j of L) { const v = L.filter((i) => acc[j * 1000 + i]).map((i) => { const a = acc[j * 1000 + i]; return [a[1] / Math.max(1, a[0]), a[3] / Math.max(1, a[2]), i, a[0] + a[2]]; }); if (!v.length || !acc[j * 1000 + v[0][2]][2]) continue; const top = (h) => v.reduce((b, x) => x[h] > b[h] ? x : b), A = top(0), B = top(1), T2 = v.reduce((b, x) => x[0] + x[1] > b[0] + b[1] ? x : b); o[j] = { best: (A[1] + B[0]) / 2, next: T2[2], n: T2[3] }; } return o; }
  // ranking value: projected wins, less up to 2 points for a pick that would still be there for the rest of my draft (stay = share of my turns, 0 to 1)
  const rankKey = (best, stay) => best - .02 * (stay || 0);
  // chance each entry is still there at my next turn
  function later(S, rng, cnt, first) { const h0 = S.order.slice(S.turn).filter((t) => t === S.me).length || 1; for (let h = 0; h < h0; h++) { finish(S, rng, null, true); if (S.turn >= S.order.length) return; for (let i = 0; i < N; i++) if (!S.taken[i]) { cnt[i] += 1 / h0; if (h === 0 && first) first[i]++; } S.turn++; } }
  function survival(S0, reps, seed, skip) { const surv = new Float64Array(N), stay = new Float64Array(N); for (let r = 0; r < reps; r++) { const S = cloneState(S0); S.turn += skip ? 1 : 0; later(S, rngOf((seed * 31 + r * 7877) | 0), stay, surv); } for (let i = 0; i < N; i++) { surv[i] /= reps; stay[i] /= reps; } return { surv, stay }; }
  function plan(S0, cands, states, reps, seed) { const o = {}; for (const c of cands) o[c] = { w: 0, a: 0, k: 0, n: 0, s: 0, ss: 0, sh: {} }; for (let q = 0; q < states; q++) { const S = cloneState(S0); finish(S, rngOf((seed * 271 + q * 6151) | 0), null, true); if (S.turn >= S.order.length) continue; const res = reserve(S, S.me), av = cands.filter((i) => !S.taken[i] && price[i] <= S.left[S.me] - res); const acc = rollouts(S, av, reps, seed * 53 + q * 17, {}); const S2 = cloneState(S), st = new Float64Array(N); S2.turn++; later(S2, rngOf((seed * 389 + q * 4099) | 0), st); for (const c of cands) if (!S.taken[c]) o[c].w += st[c]; for (const c of cands) { o[c].a++; const x = acc[c]; if (x) { o[c].k++; o[c].n += x.n; o[c].s += x.s; o[c].ss += x.ss; for (const h in x.sh) { const y = o[c].sh[h] || (o[c].sh[h] = [0, 0]); y[0] += x.sh[h][0]; y[1] += x.sh[h][1]; } } } } return o; }
  function predict(S0, reps, seed) { const t = S0.order[S0.turn], c = {}; for (let r = 0; r < reps; r++) { const S = cloneState(S0); const i = autoPick(S, t, rngOf((seed * 37 + r * 911) | 0), OPP); c[i] = (c[i] || 0) + 1; } return c; }
  // value of a candidate = its best plan shape (shrunk), so picks are judged on being followed up well
  function value(a) { const m = a.s / a.n; let b = m; for (const k in a.sh) { const q = a.sh[k]; const v = (q[1] + m * 20) / (q[0] + 20); if (v > b) b = v; } return { mean: m, best: b, se: Math.sqrt(Math.max(1e-9, a.ss / a.n - m * m) / a.n), n: a.n }; }
  function recommend(S, o) { o = o || {}; let c = candidates(S, o.limit || 26); if (o.include) for (const i of o.include) if (!c.includes(i)) c.push(i); if (S.rost[S.me].length >= S.minP) c.push(-1); let acc = {}; let seed = o.seed || 1; const st = o.stages || [[10, 1], [20, .45], [40, .22]]; for (const [reps, keep] of st) { rollouts(S, c, reps, seed, acc); seed += reps; c = c.slice().sort((x, y) => value(acc[y]).best - value(acc[x]).best).slice(0, Math.max(3, Math.ceil(c.length * keep))); } return Object.keys(acc).map((k) => Object.assign({ i: +k }, value(acc[k]))).sort((a, b) => b.best - a.best).filter((x) => c.includes(x.i)).concat(Object.keys(acc).map((k) => Object.assign({ i: +k }, value(acc[k]))).filter((x) => !c.includes(x.i)).sort((a, b) => b.best - a.best)); }
  return { E, N, T, pop, price, KS, Q, num, mega, fl, bit, wea, wu, terr, versus, sig, bo3, buildState, cloneState, take, legal, reserve, autoPick, finish, score, candidates, rollouts, pairs, deep, planValue, rankKey, survival, plan, predict, value, recommend, synGain, matchGain, snake, OPP, myPol, SHAPES, rngOf, phi, setOpp(p) { Object.assign(OPP, p); } };
}
return { create };
});
