// ===== Modèle hydraulique du banc HM 122 (pertes de charge dans des conduites) =====
// Repris tel quel de la paillasse virtuelle HTML du banc.
(function(G){
"use strict";
const g = 9.81;
const TT = [15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30];
const NU = [1.139,1.109,1.081,1.053,1.027,1.002,0.978,0.955,0.933,0.911,0.893,0.873,0.854,0.836,0.818,0.801];
const RH = [999.1,998.9,998.8,998.6,998.4,998.2,998.0,997.8,997.5,997.3,997.0,996.8,996.5,996.2,995.9,995.6];
const interp = (T, Y) => { const i = Math.max(0, Math.min(TT.length - 2, Math.floor(T - 15))); return Y[i] + (Y[i+1] - Y[i]) * (T - TT[i]); };
const dyn = (Q, d) => { const v = Q / 3600 / (Math.PI * d * d / 4); return v * v / (2 * g); };    // m, Q en m3/h
function colebrook(Re, kd){ if (Re < 1) return 0; if (Re < 2320) return 64 / Re;
  let l = 0.02; for (let i = 0; i < 30; i++) { const s = -2 * Math.log10(kd / 3.71 + 2.51 / (Re * Math.sqrt(l))); l = 1 / (s * s); } return l; }
function make122(){
  const M = { T: 25, nu: 0.893e-6, rho: 997,
    pump: false, pumpAir: true, x10: 0, v7: 90, v8: "B2", v: [false,false,false,false,false,false],
    obj: { type: "boisseau", ang: 90, turns: 0 },   // organe monté dans la portion 5
    H0: 15, a: 0.34, zl: 1.2, Pst: 0.10, res: null };
  M.setT = T => { M.T = T; M.nu = interp(T, NU) * 1e-6; M.rho = interp(T, RH); };
  // ---- portions de mesure
  const S = [
    { n:1, t:"Tuyau de cuivre 28 × 1", d:0.026, k:0.10e-3, L:[0,0.55,1.1,1.65,2.2] },
    { n:2, t:"Tuyau de cuivre 22 × 1", d:0.020, k:0.006e-3, L:[0,0.55,1.1,1.65,2.2] },
    { n:3, t:"Tuyau d'acier galvanisé 1/2\"", d:0.016, k:0.15e-3, L:[0,0.55,1.1,1.65,2.2] },
    { n:4, t:"Rétrécissement et élargissement", d:0.026, L:[0,0.35,0.7,0.9,1.25,1.45,1.8,2.15], dk:[0.026,0.026,0.026,0.016,0.016,0.026,0.026,0.026],
      seg:[ Q => 4.4e-3*Q*Q, Q => 6.2e-3*Q*Q, Q => 0.175*Q*Q, Q => 0.024*Q*Q, Q => -0.0022*Q*Q, Q => 5.5e-3*Q*Q, Q => 5.0e-3*Q*Q ] },
    { n:5, t:"Organes de tuyauterie", d:0.016, L:[0,0.44,0.88,1.32,1.76,2.2], organ:true },
    { n:6, t:"Coudes grand rayon et petit rayon 22 × 1", d:0.020, L:[0,0.35,0.7,0.9,1.25,1.45,1.8,2.15],
      seg:[ Q => 0.0173*Q*Q, Q => 0.0153*Q*Q, Q => 0.0481*Q*Q, Q => 0.0238*Q*Q, Q => 0.074*Q*Q, Q => 0.0136*Q*Q, Q => 0.0204*Q*Q ] } ];
  M.S = S;
  const straight = (s, L, Q) => { if (Q <= 0) return 0; const v = Q / 3600 / (Math.PI * s.d * s.d / 4), Re = v * s.d / M.nu; return colebrook(Re, s.k / s.d) * L / s.d * dyn(Q, s.d); };
  const s5pipe = Q => 0.058 * Math.pow(Math.max(Q, 0), 1.82);
  // organes de la portion 5 (coefficient ζ rapporté à d = 16 mm)
  M.zOrg = () => { const o = M.obj; if (!o) return null;
    if (o.type === "boisseau") { if (o.ang <= 0) return Infinity; const p = Math.pow(o.ang / 90, 1.8); return 0.76 + 30 * Math.pow(1 / p - 1, 2); }
    if (o.type === "siege") { if (o.turns <= 0) return Infinity; const p = Math.min(1, Math.pow(o.turns / 2.2, 0.85)); return 13.4 + 60 * Math.pow(1 / p - 1, 2); }
    if (o.type === "fine") { if (o.turns <= 0.8) return Infinity; const p = Math.min(1, (o.turns - 0.8) / 7.7); return 260 / (p * p); }
    return null; };
  // pertes entre prises (m) pour la portion s, segment j (de la prise j à j+1)
  M.seg = (s, j, Q) => { const q = Math.abs(Q), sg = Math.sign(Q);
    if (s.seg) return sg * s.seg[j](q);
    if (s.organ) { let h = s5pipe(q); if (j === 2) { const z = M.zOrg(); h += (isFinite(z) ? z : 1e6) * dyn(q, 0.016); } return sg * h; }
    return sg * straight(s, s.L[j+1] - s.L[j], q); };
  // pertes à l'entrée (robinet d'arrêt, té, 0,15 m) et à la sortie de la portion
  const ioIn = (s, Q) => 1.6 * dyn(Q, s.d), ioOut = (s, Q) => 1.6 * dyn(Q, s.d);
  M.secLoss = (s, Q) => { const q = Math.abs(Q); let h = ioIn(s, q) + ioOut(s, q); for (let j = 0; j < s.L.length - 1; j++) h += Math.abs(M.seg(s, j, q)); return Math.sign(Q) * h; };
  // V10 vanne de réglage fin (alimentation, 0 à 8 tours), V7 robinet du retour (0 à 90°)
  M.kUp = () => { const x = M.x10; if (x <= 0) return Infinity; const p = Math.min(1, x / 8); return 0.28 + 0.45 * (1 / (p * p) - 1); };
  M.kRet = () => { if (M.v7 <= 0) return Infinity; const p = Math.pow(M.v7 / 90, 1.6); return 0.12 + 1.5 * Math.pow(1 / p - 1, 2); };
  M.Hp = Q => (M.pumpAir ? 0.45 : 1) * (M.H0 - M.a * Q * Q);
  // ---- résolution : un collecteur A (après V10) et un collecteur B (avant V7)
  const leak5 = () => M.v[4] && !M.obj;
  M.solve = () => {
    const kUp = M.kUp(), kRet = M.kRet(), open = S.map((s, i) => M.v[i] && !(i === 4 && (!M.obj || !isFinite(M.zOrg()))));
    const leak = leak5() && M.pump;
    const res = { Q: 0, Qs: [0,0,0,0,0,0], HA: 0, HB: 0, leak: false };
    if (!M.pump || !isFinite(kUp)) { M.res = res; return res; }
    // débit d'une portion pour une perte dh (bisection)
    const qSec = (i, dh) => { if (dh <= 0) return 0; let lo = 0, hi = 6; if (M.secLoss(S[i], hi) < dh) return hi; for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; if (M.secLoss(S[i], m) > dh) hi = m; else lo = m; } return (lo + hi) / 2; };
    const qLeak = dh => dh <= 0 ? 0 : Math.sqrt(dh / (1.5 * dyn(1, 0.016)));
    // pour une valeur de Q pompe : HA = Hp − kUp Q² − zl ; HB tel que Σ Qs(HA − HB) = Q et HB = kRet Q²
    const F = Q => { const HA = M.Hp(Q) - kUp * Q * Q - M.zl; if (!isFinite(kRet)) { // retour fermé : pas de débit dans les portions
        return { HA, HB: HA, Qs: [0,0,0,0,0,0], f: -Q - (leak ? 0 : 0) + (leak ? qLeak(HA) : 0) }; }
      const HB = kRet * Q * Q, Qs = S.map((s, i) => open[i] ? qSec(i, HA - HB) : 0), ql = leak ? qLeak(HA) : 0;
      return { HA, HB, Qs, ql, f: Qs.reduce((a, b) => a + b, 0) + ql - Q }; };
    let lo = 0, hi = 6; const f0 = F(0); let sol;
    if (f0.f <= 0) sol = F(0); else { for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (F(m).f > 0) lo = m; else hi = m; } sol = F((lo + hi) / 2); sol.Q = (lo + hi) / 2; }
    res.Q = sol.Q || 0; res.Qs = sol.Qs; res.HA = sol.HA; res.HB = sol.HB; res.leak = leak && (sol.ql || 0) > 0.01; res.Qret = res.Qs.reduce((a, b) => a + b, 0);
    M.res = res; return res; };
  // ---- pression relative (m CE, au niveau du zéro des manomètres) à une prise "s.k"
  M.TAPS = []; S.forEach(s => s.L.forEach((L, k) => M.TAPS.push(`${s.n}.${k+1}`)));
  M.P = id => { const [sn, kn] = id.split(".").map(Number), s = S[sn - 1], k = kn - 1, r = M.res;
    if (!r || !M.pump) return M.Pst;
    let H; const Q = r.Qs[sn - 1];
    if (!M.v[sn - 1] || (sn === 5 && !M.obj)) { // portion isolée en amont : elle est à la pression du collecteur B
      H = r.HB; return H + M.Pst; }
    if (sn === 5 && !isFinite(M.zOrg())) { // organe fermé : amont à la pression de A, aval à la pression de B
      return (k <= 2 ? r.HA - 1.6 * 0 : r.HB) + M.Pst; }
    H = r.HA - ioIn(s, Q); let p = H - dyn(Q, s.d);
    for (let j = 0; j < k; j++) p -= M.seg(s, j, Q);
    return p + M.Pst; };
  M.rotaRead = () => { const q = M.res ? M.res.Q : 0; if (q <= 0) return 0; const e = 0.048 - 0.012 * q; return q * (1 + e) * M.rotK; };
  M.rotK = 1;
  return M; }
G.make122 = make122;
})(typeof window !== "undefined" ? window : globalThis);
