{
const T = THREE;
const stage = document.getElementById('stage');
const btnXR = document.getElementById('xr');

/* =========================================================
   Chimie : dosage d'un monoacide par la soude
   ========================================================= */
const Kw = 1e-14, Va = 20.0, ca = 0.100, cb = 0.100, VMAX = 25, DROP = 0.05;
const ACIDES = [
  {nom: 'HCl (acide fort)', pKa: -3},
  {nom: 'CH₃COOH (pKa = 4,76)', pKa: 4.76}
];
let iAcide = 0;
function pH(Vb) {
  const Vt = Va + Vb, Ca = ca * Va / Vt, Na = cb * Vb / Vt, Ka = 10 ** -ACIDES[iAcide].pKa;
  let lo = -15, hi = 1;
  for (let k = 0; k < 70; k++) {
    const m = (lo + hi) / 2, h = 10 ** m;
    const f = h + Na - Kw / h - Ca * Ka / (Ka + h);
    if (f > 0) hi = m; else lo = m;
  }
  return -(lo + hi) / 2;
}
const fr = (x, d) => x.toFixed(d).replace('.', ',');

/* =========================================================
   Rendu
   ========================================================= */
const renderer = new T.WebGLRenderer({antialias: true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputEncoding = T.sRGBEncoding;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.xr.enabled = true;
stage.appendChild(renderer.domElement);
const ANISO = renderer.capabilities.getMaxAnisotropy();

const scene = new T.Scene();
scene.background = new T.Color(0xdfe3e6);
const camera = new T.PerspectiveCamera(58, 1, 0.01, 50);
camera.position.set(-0.06, 1.32, 0.18);
camera.lookAt(-0.06, 1.24, -0.6);

// Environnement réfléchi par le verre et le métal (salle avec néons et fenêtre)
{
  const pm = new T.PMREMGenerator(renderer);
  const env = new T.Scene();
  env.add(new T.Mesh(new T.BoxGeometry(8, 4, 8), new T.MeshBasicMaterial({color: 0x8d969e, side: T.BackSide})));
  const neon = new T.MeshBasicMaterial({color: new T.Color(7, 7, 7)});
  for (const x of [-1.6, 0, 1.6]) { const l = new T.Mesh(new T.PlaneGeometry(1.2, 0.25), neon); l.position.set(x, 1.95, -0.4); l.rotation.x = Math.PI / 2; env.add(l); }
  const fen = new T.Mesh(new T.PlaneGeometry(3, 1.4), new T.MeshBasicMaterial({color: new T.Color(3, 3.3, 3.8)}));
  fen.position.set(3.95, 0.4, 0); fen.rotation.y = -Math.PI / 2; env.add(fen);
  scene.environment = pm.fromScene(env, 0.03).texture;
}
scene.add(new T.HemisphereLight(0xffffff, 0x6d7279, 0.35));
const sun = new T.DirectionalLight(0xffffff, 1.4);
sun.position.set(0.7, 2.8, 0.9);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {left: -1, right: 1, top: 1, bottom: -1, near: 0.5, far: 6});
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.01;
sun.target.position.set(0, 0.9, -0.58);
scene.add(sun, sun.target);

const world = new T.Group(); scene.add(world);

/* ---------- Matériaux et aides ---------- */
const std = (c, r = 0.6, m = 0, o = {}) => new T.MeshStandardMaterial(Object.assign({color: c, roughness: r, metalness: m}, o));
const verre = new T.MeshPhysicalMaterial({color: 0xf4f9ff, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.22, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.8, depthWrite: false, side: T.DoubleSide});
const chrome = std(0xcfd3d7, 0.18, 1);
function add(g, m, x = 0, y = 0, z = 0, parent = world) {
  const o = new T.Mesh(g, m); o.position.set(x, y, z);
  o.castShadow = !m.transparent; o.receiveShadow = true;
  if (m === verre) o.renderOrder = 3;
  parent.add(o); return o;
}
function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = ANISO;
  t.userData = {c}; return t;
}
const lathe = (pts, seg = 48) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), seg);
// impression sur la face avant d'une pièce cylindrique (graduations, étiquettes)
function imprime(r, h, arc, t, x, y, z, parent = world) {
  const g = new T.CylinderGeometry(r, r, h, 48, 1, true, -arc / 2, arc);
  return add(g, std(0xffffff, 0.55, 0, {map: t, alphaTest: 0.35}), x, y, z, parent);
}

/* ---------- Salle ---------- */
{
  const sol = tex(512, 512, (g) => {
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const v = 182 + ((i + j) % 2) * 6; g.fillStyle = `rgb(${v},${v + 4},${v + 8})`; g.fillRect(i * 256, j * 256, 256, 256);
      for (let k = 0; k < 60; k++) { g.fillStyle = 'rgba(90,95,100,.08)'; g.fillRect(i * 256 + Math.random() * 256, j * 256 + Math.random() * 256, 3, 3); }
    }
    g.strokeStyle = '#8d9298'; g.lineWidth = 3; for (const p of [0, 256, 512]) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 512); g.moveTo(0, p); g.lineTo(512, p); g.stroke(); }
  });
  sol.wrapS = sol.wrapT = T.RepeatWrapping; sol.repeat.set(8, 8);
  add(new T.PlaneGeometry(10, 10), std(0xffffff, 0.75, 0, {map: sol}), 0, 0, 0).rotation.x = -Math.PI / 2;
  add(new T.BoxGeometry(5, 3, 4), std(0xe7eaec, 0.9, 0, {side: T.BackSide}), 0, 1.5, 1.05).castShadow = false;
  const faience = tex(512, 512, (g) => {
    g.fillStyle = '#d3d7db'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const v = 240 + Math.round(Math.random() * 8); g.fillStyle = `rgb(${v},${v},${v + 2})`; g.fillRect(i * 128 + 3, j * 128 + 3, 122, 122);
    }
  });
  faience.wrapS = faience.wrapT = T.RepeatWrapping; faience.repeat.set(5 / 0.6, 1.6 / 0.6);
  add(new T.PlaneGeometry(5, 1.6), std(0xffffff, 0.25, 0, {map: faience}), 0, 0.8, -0.945).castShadow = false;
  const neon = new T.MeshBasicMaterial({color: 0xffffff, toneMapped: false});
  for (const x of [-1.2, 0, 1.2]) add(new T.PlaneGeometry(1.2, 0.2), neon, x, 2.99, -0.3).rotation.x = Math.PI / 2;
}

/* ---------- Paillasse ---------- */
add(new T.BoxGeometry(1.6, 0.82, 0.62), std(0xe4e5df, 0.7), 0, 0.41, -0.56);
add(new T.BoxGeometry(1.64, 0.035, 0.68), std(0x1b1e22, 0.5, 0, {envMapIntensity: 0.35}), 0, 0.8825, -0.58);
add(new T.BoxGeometry(1.6, 0.09, 0.02), std(0x2e3236, 0.8), 0, 0.045, -0.255);
for (const x of [-0.6, -0.2, 0.2, 0.6]) {
  add(new T.BoxGeometry(0.385, 0.7, 0.014), std(0xd3d6cf, 0.55), x, 0.45, -0.245);
  add(new T.BoxGeometry(0.12, 0.012, 0.012), chrome, x, 0.74, -0.232);
}

/* ---------- Agitateur magnétique ---------- */
const Z0 = -0.58;
add(new T.BoxGeometry(0.16, 0.065, 0.2), std(0xf1f1ee, 0.45), 0, 0.9325, -0.565);
add(new T.BoxGeometry(0.15, 0.006, 0.15), std(0xd6dade, 0.3), 0, 0.968, Z0);
add(new T.BoxGeometry(0.16, 0.032, 0.002), std(0x30353b, 0.4), 0, 0.934, -0.4645);
for (const x of [-0.045, 0.045]) add(new T.CylinderGeometry(0.011, 0.011, 0.012, 24), std(0x2a2d31, 0.5), x, 0.934, -0.459).rotation.x = Math.PI / 2;
add(new T.SphereGeometry(0.0025, 10, 8), new T.MeshBasicMaterial({color: 0x39d353, toneMapped: false}), 0, 0.944, -0.4635);

/* ---------- Bécher de 100 mL ---------- */
const Y0 = 0.971, RB = 0.0255, RI = 0.0235, HB = 0.072;
const RL = 0.0231, KB = 1e-6 / (Math.PI * RL * RL), YL = Y0 + 0.0035; // KB : m par mL
add(lathe([[0, 0], [RB - 0.003, 0], [RB, 0.003], [RB, HB - 0.001], [RB + 0.0013, HB + 0.0012], [RB - 0.0004, HB + 0.0022], [RI, HB], [RI, 0.0035], [0, 0.0035]]), verre, 0, Y0, Z0);
imprime(RB + 0.0004, HB, 1.7, tex(256, 512, (g, w, h) => {
  const y = v => h - ((0.0035 + v * KB) / HB) * h;
  g.fillStyle = '#fff'; g.font = 'bold 34px system-ui,sans-serif';
  for (let v = 10; v <= 100; v += 10) {
    const big = v % 20 === 0; g.fillRect(70, y(v) - 2, big ? 70 : 45, 4);
    if (big && v < 100) g.fillText(String(v), 150, y(v) + 12);
  }
  g.font = 'bold 30px system-ui,sans-serif'; g.fillText('100 mL', 80, y(100) - 18);
  g.font = '22px system-ui,sans-serif'; g.fillText('APPROX.', 92, h - 30);
}), 0, Y0 + HB / 2, Z0);
const liqMat = new T.MeshPhysicalMaterial({color: 0xcfe3f5, roughness: 0.04, transparent: true, opacity: 0.5, depthWrite: false, clearcoat: 1, envMapIntensity: 1.5});
const gLiq = new T.CylinderGeometry(RL, RL, 1, 40); gLiq.translate(0, 0.5, 0);
const liq = add(gLiq, liqMat, 0, YL, Z0); liq.renderOrder = 1;
const surfBecher = add(new T.TorusGeometry(RL - 0.0003, 0.0007, 8, 40), std(0xb8c6d2, 0.2, 0, {transparent: true, opacity: 0.7}), 0, YL, Z0);
surfBecher.rotation.x = Math.PI / 2;
const barreau = new T.Group(); barreau.position.set(0, Y0 + 0.0065, Z0); world.add(barreau);
add(new T.CylinderGeometry(0.003, 0.003, 0.016, 12), std(0xf7f7f7, 0.35), 0, 0, 0, barreau).rotation.z = Math.PI / 2;

/* ---------- Électrode de pH et pH-mètre ---------- */
const EX = -0.014, EZ = Z0 - 0.008;
add(new T.SphereGeometry(0.0055, 16, 12), verre, EX, Y0 + 0.009, EZ);
add(new T.CylinderGeometry(0.0055, 0.0055, 0.03, 20), verre, EX, Y0 + 0.024, EZ);
add(new T.CylinderGeometry(0.006, 0.006, 0.12, 20), std(0x2b2f34, 0.35), EX, Y0 + 0.099, EZ);
add(new T.CylinderGeometry(0.0068, 0.0068, 0.022, 20), std(0x111214, 0.5), EX, Y0 + 0.17, EZ);
{
  const pts = [[EX, Y0 + 0.18, EZ], [EX - 0.006, Y0 + 0.235, EZ - 0.05], [0.08, 1.22, -0.74], [0.3, 1.02, -0.66], [0.3, 0.955, -0.56]].map(p => new T.Vector3(...p));
  add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, 0.0022, 8), std(0x15171a, 0.5));
}
add(new T.BoxGeometry(0.12, 0.05, 0.15), std(0x3a4047, 0.5), 0.3, 0.925, -0.47);
const lcdTex = tex(512, 256, () => {});
const lcd = add(new T.PlaneGeometry(0.09, 0.045), new T.MeshBasicMaterial({map: lcdTex, toneMapped: false}), 0.3, 0.9505, -0.478);
lcd.rotation.x = -Math.PI / 2;
for (const x of [0.27, 0.3, 0.33]) add(new T.CylinderGeometry(0.006, 0.006, 0.004, 16), std(0x9aa3ab, 0.4), x, 0.952, -0.427);
function drawLCD() {
  const g = lcdTex.userData.c.getContext('2d');
  g.fillStyle = '#9fb59a'; g.fillRect(0, 0, 512, 256);
  g.fillStyle = '#1c241b'; g.font = 'bold 120px ui-monospace,monospace'; g.textAlign = 'right';
  g.fillText(fr(pH(versé), 2), 400, 175); g.font = 'bold 48px system-ui,sans-serif'; g.fillText('pH', 490, 175);
  g.font = '36px system-ui,sans-serif'; g.fillText('25,0 °C', 490, 235); g.textAlign = 'left';
  lcdTex.needsUpdate = true;
}

/* ---------- Statif et pince ---------- */
const SX = 0.16;
add(new T.BoxGeometry(0.13, 0.012, 0.22), std(0x2f353b, 0.55, 0.3), SX, 0.906, -0.6);
add(new T.CylinderGeometry(0.006, 0.006, 0.9, 20), chrome, SX, 1.356, Z0);
add(new T.BoxGeometry(0.03, 0.03, 0.03), std(0x3a4047, 0.4, 0.5), SX, 1.40, Z0);
add(new T.CylinderGeometry(0.0045, 0.0045, SX - 0.012, 12), chrome, SX / 2 + 0.006, 1.40, Z0).rotation.z = Math.PI / 2;
for (const dz of [-0.0085, 0.0085]) add(new T.BoxGeometry(0.03, 0.014, 0.004), std(0x1e2124, 0.9), 0.008, 1.40, Z0 + dz);

/* ---------- Burette de 25 mL ---------- */
const BY = 1.12, BL = 0.48, RBu = 0.006, RLb = 0.0040;
add(lathe([[RBu, BY + BL + 0.05], [RBu, BY - 0.015], [0.003, 1.088], [0.0028, 1.084]], 32), verre, 0, 0, Z0);
add(new T.TorusGeometry(RBu, 0.0008, 8, 32), verre, 0, BY + BL + 0.05, Z0).rotation.x = Math.PI / 2;
add(lathe([[0.0042, BY + BL + 0.045], [0.0042, BY + BL + 0.075], [0.024, BY + BL + 0.115], [0.025, BY + BL + 0.118]], 32), std(0xf3f3f0, 0.35, 0, {transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false}), 0, 0, Z0);
add(lathe([[0.0028, 1.072], [0.0026, 1.06], [0.0012, 1.036], [0.0008, 1.034]], 24), verre, 0, 0, Z0);
// robinet : clé en PTFE, axe horizontal tourné vers l'utilisateur
add(new T.CylinderGeometry(0.0055, 0.0055, 0.032, 24), std(0xf2f2ef, 0.35), 0, 1.078, Z0).rotation.x = Math.PI / 2;
add(new T.CylinderGeometry(0.007, 0.007, 0.006, 6), std(0x9aa3ab, 0.4, 0.6), 0, 1.078, Z0 - 0.019).rotation.x = Math.PI / 2;
const robinet = new T.Group(); robinet.position.set(0, 1.078, Z0 + 0.019); world.add(robinet);
add(new T.BoxGeometry(0.036, 0.009, 0.004), std(0x1747a0, 0.4), 0, 0, 0, robinet);
add(new T.CylinderGeometry(0.0045, 0.0045, 0.006, 16), std(0x1747a0, 0.4), 0, 0, 0, robinet).rotation.x = Math.PI / 2;
const hitRob = new T.Mesh(new T.SphereGeometry(0.035, 12, 8), new T.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}));
hitRob.position.copy(robinet.position); hitRob.userData.action = 'robinet'; world.add(hitRob);
// soude dans la burette + ménisque
add(new T.CylinderGeometry(0.0026, 0.0026, BY - 1.088, 12), std(0xe6f1ff, 0.1, 0, {transparent: true, opacity: 0.35, depthWrite: false}), 0, (BY + 1.088) / 2, Z0);
const gBur = new T.CylinderGeometry(RLb, RLb, 1, 24); gBur.translate(0, 0.5, 0);
const burLiq = add(gBur, new T.MeshPhysicalMaterial({color: 0xe6f1ff, roughness: 0.05, transparent: true, opacity: 0.35, depthWrite: false}), 0, BY, Z0);
burLiq.renderOrder = 1;
const menisque = add(new T.TorusGeometry(RLb - 0.0004, 0.0006, 8, 32), std(0x23477c, 0.3, 0, {transparent: true, opacity: 0.85}), 0, BY + BL, Z0);
menisque.rotation.x = Math.PI / 2;
// graduations imprimées sur le verre (0 en haut, 25 en bas), chiffrées tous les mL
{
  const H = 8192, W = 256, ARC = 2.4, RG = RBu + 0.0002, HG = BL + 0.02;
  const pxV = H / HG, pxH = W / (ARC * RG), sx = pxH / pxV;
  const t = tex(W, H, (g) => {
    g.fillStyle = '#0d2a6b';
    for (let i = 0; i <= 250; i++) {
      const y = (0.01 + i * BL / 250) * pxV;
      const L = i % 10 === 0 ? 92 : i % 5 === 0 ? 64 : 36;
      g.fillRect(70, y - 2, L, 4);
      if (i % 10 === 0) {
        g.save(); g.translate(170, y + 18); g.scale(sx, 1); g.font = 'bold 64px system-ui,sans-serif'; g.fillText(String(i / 10), 0, 0); g.restore();
      }
    }
    g.save(); g.translate(172, 80); g.scale(sx, 1); g.font = 'bold 40px system-ui,sans-serif'; g.fillText('mL', 0, 0); g.restore();
  });
  t.generateMipmaps = true;
  imprime(RG, HG, ARC, t, 0, BY + BL / 2, Z0);
}

/* ---------- Flacons et verrerie d'appoint ---------- */
function flacon(x, z, mat, rb, hb, rn, hn, capCol, titre, lignes) {
  add(lathe([[0, 0], [rb - 0.004, 0], [rb, 0.004], [rb, hb], [rb * 0.62, hb + 0.026], [rn, hb + 0.036], [rn, hb + 0.036 + hn]], 40), mat, x, 0.9, z);
  add(new T.CylinderGeometry(rn + 0.003, rn + 0.003, 0.022, 24), std(capCol, 0.5), x, 0.9 + hb + 0.036 + hn + 0.008, z);
  imprime(rb + 0.0006, hb * 0.55, 1.7, tex(512, 384, (g, w, h) => {
    g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8102e'; g.lineWidth = 8; g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = '#15191d'; g.font = 'bold 54px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText(titre, w / 2, 100);
    g.font = '40px system-ui,sans-serif'; lignes.forEach((l, i) => g.fillText(l, w / 2, 170 + i * 56));
  }), x, 0.9 + hb * 0.48, z);
}
const ambre = new T.MeshPhysicalMaterial({color: 0x7a3a08, roughness: 0.08, transparent: true, opacity: 0.82, clearcoat: 1, depthWrite: false});
const pe = std(0xf1f0ea, 0.55, 0, {transparent: true, opacity: 0.92});
flacon(-0.48, -0.8, ambre, 0.034, 0.12, 0.013, 0.02, 0x1b1d20, 'HCl', ['acide chlorhydrique', 'c = 0,100 mol·L⁻¹']);
flacon(-0.38, -0.8, ambre, 0.034, 0.12, 0.013, 0.02, 0x1b1d20, 'CH₃COOH', ['acide éthanoïque', 'c = 0,100 mol·L⁻¹']);
flacon(-0.27, -0.8, pe, 0.036, 0.13, 0.014, 0.02, 0x1d5fbf, 'NaOH', ['soude', 'c = 0,100 mol·L⁻¹']);
// pissette d'eau distillée
add(lathe([[0, 0], [0.033, 0], [0.036, 0.006], [0.036, 0.14], [0.02, 0.16], [0.014, 0.165]], 40), std(0xf4f6f8, 0.5, 0, {transparent: true, opacity: 0.85}), 0.52, 0.9, -0.74);
add(new T.CylinderGeometry(0.016, 0.016, 0.02, 24), std(0xf4f6f8, 0.5), 0.52, 1.075, -0.74);
add(new T.TubeGeometry(new T.CatmullRomCurve3([[0, 0.185, 0], [0, 0.215, 0], [0.012, 0.232, 0.008], [0.045, 0.22, 0.03]].map(p => new T.Vector3(p[0] + 0.52, p[1] + 0.9, p[2] - 0.74))), 20, 0.0022, 8), std(0xf4f6f8, 0.5));
// erlenmeyer de 250 mL
add(lathe([[0, 0], [0.04, 0], [0.043, 0.004], [0.017, 0.11], [0.015, 0.125], [0.0175, 0.131]], 40), verre, -0.14, 0.9, -0.78);

/* =========================================================
   Panneau de mesure, boutons, journal
   ========================================================= */
const pTex = tex(1024, 768, () => {}); const px = pTex.userData.c.getContext('2d');
const panG = new T.Group(); panG.position.set(-0.43, 1.33, -0.66); panG.rotation.y = 0.38; world.add(panG);
add(new T.BoxGeometry(0.5, 0.38, 0.012), std(0x23272c, 0.4), 0, 0, -0.007, panG);
add(new T.PlaneGeometry(0.48, 0.36), new T.MeshBasicMaterial({map: pTex, toneMapped: false}), 0, 0, 0, panG);
let points = [];
function drawPanel() {
  const V = versé;
  px.fillStyle = '#fff'; px.fillRect(0, 0, 1024, 768);
  px.fillStyle = '#15191d'; px.font = 'bold 42px system-ui,sans-serif';
  px.fillText('Dosage acide-base', 40, 64);
  px.font = '26px system-ui,sans-serif'; px.fillStyle = '#444';
  px.fillText('Acide : ' + ACIDES[iAcide].nom + ' ; c = 0,100 mol·L⁻¹ ; V = 20,0 mL', 40, 110);
  px.fillText('Titrant : soude (Na⁺, HO⁻) ; c = 0,100 mol·L⁻¹ ; indicateur : phénolphtaléine', 40, 146);
  px.fillStyle = '#d81b7a'; px.font = 'bold 96px system-ui,sans-serif';
  px.fillText('pH = ' + fr(pH(V), 2), 40, 270);
  px.fillStyle = '#15191d'; px.font = '44px system-ui,sans-serif';
  px.fillText('V versé = ' + fr(V, 2) + ' mL', 600, 262);
  const x0 = 90, x1 = 990, y0 = 730, y1 = 320, X = v => x0 + (x1 - x0) * v / VMAX, Y = p => y0 - (y0 - y1) * p / 14;
  px.strokeStyle = '#ccd'; px.lineWidth = 1; px.font = '22px system-ui,sans-serif'; px.fillStyle = '#555';
  for (let p = 0; p <= 14; p += 2) { px.beginPath(); px.moveTo(x0, Y(p)); px.lineTo(x1, Y(p)); px.stroke(); px.fillText(p, x0 - 40, Y(p) + 8); }
  for (let v = 0; v <= VMAX; v += 5) px.fillText(v, X(v) - 8, y0 + 30);
  px.fillText('pH', x0 - 60, y1 - 14); px.fillText('V (mL)', x1 - 70, y0 - 10);
  px.strokeStyle = '#15191d'; px.lineWidth = 2; px.strokeRect(x0, y1, x1 - x0, y0 - y1);
  px.fillStyle = '#1d6fd8';
  for (const [v, p] of points) { px.beginPath(); px.arc(X(v), Y(p), 4, 0, 7); px.fill(); }
  pTex.needsUpdate = true;
  drawLCD();
}

const boutons = [];
function bouton(label, action, col, row, couleur) {
  const t = tex(384, 128, () => {}); const g = t.userData.c.getContext('2d');
  const draw = (on) => {
    g.clearRect(0, 0, 384, 128);
    g.fillStyle = on ? '#15191d' : couleur; g.beginPath(); g.roundRect ? g.roundRect(4, 4, 376, 120, 28) : g.rect(4, 4, 376, 120); g.fill();
    g.fillStyle = '#fff'; g.font = 'bold 44px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(label, 192, 66); t.needsUpdate = true;
  };
  const b = add(new T.PlaneGeometry(0.15, 0.05), new T.MeshBasicMaterial({map: t, transparent: true, toneMapped: false}), -0.5 + col * 0.165, 1.08 - row * 0.065, -0.5);
  b.castShadow = false; b.rotation.set(-0.35, 0.3, 0);
  b.userData = {action, draw, flash: 0};
  draw(false); boutons.push(b);
}
bouton('Maintenir : verser', 'verser', 0, 0, '#1d6fd8');
bouton('+ 1 goutte', 'goutte', 1, 0, '#3a7d44');
bouton('+ 0,5 mL', 'demi', 0, 1, '#3a7d44');
bouton("Changer d'acide", 'acide', 1, 1, '#7a5195');
bouton('Recommencer', 'reset', 0, 2, '#8a3b12');

const lTex = tex(1024, 560, () => {}); const lx = lTex.userData.c.getContext('2d');
const logPanel = add(new T.PlaneGeometry(0.4, 0.22), new T.MeshBasicMaterial({map: lTex, toneMapped: false}), 0.45, 1.36, -0.64);
logPanel.rotation.y = -0.4; logPanel.castShadow = false;
function drawLog() {
  lx.fillStyle = '#1b2026'; lx.fillRect(0, 0, 1024, 560);
  lx.fillStyle = '#fff'; lx.font = 'bold 34px system-ui,sans-serif'; lx.fillText('Journal (' + journal.length + ')', 24, 48);
  lx.font = '24px ui-monospace,monospace';
  const lignes = [];
  for (const l of journal.slice(-14)) { let s = l; while (s.length > 70) { lignes.push(s.slice(0, 70)); s = '   ' + s.slice(70); } lignes.push(s); }
  lignes.slice(-15).forEach((l, i) => { lx.fillStyle = /ERREUR|error/.test(l) ? '#ff7b9c' : /warn/.test(l) ? '#ffd166' : '#cfe3f5'; lx.fillText(l, 24, 92 + i * 31); });
  lTex.needsUpdate = true;
}
window.onJournal = drawLog; drawLog();

/* =========================================================
   État du dosage
   ========================================================= */
let versé = 0, enVol = 0, file = 0, ouvert = false, tGoutte = 0;
const gouttes = [];
const gG = new T.SphereGeometry(0.0022, 10, 8);
const mG = new T.MeshPhysicalMaterial({color: 0xeef6ff, roughness: 0.02, transparent: true, opacity: 0.7, clearcoat: 1});
function reset() {
  versé = 0; enVol = 0; file = 0; ouvert = false;
  for (const d of gouttes) world.remove(d); gouttes.length = 0;
  points = [[0, pH(0)]]; majVisuel(); drawPanel();
}
function lancerGoutte() {
  if (versé + enVol + DROP > VMAX + 1e-9) return false;
  const d = new T.Mesh(gG, mG); d.position.set(0, 1.032, Z0); d.userData.v = 0;
  world.add(d); gouttes.push(d); enVol += DROP; return true;
}
const surface = () => YL + (Va + versé) * KB;
function majVisuel() {
  liq.scale.y = (Va + versé) * KB;
  surfBecher.position.y = surface();
  const niveau = BY + BL * Math.max(0, VMAX - versé - enVol) / VMAX;
  burLiq.scale.y = Math.max(0.0001, niveau - BY);
  menisque.position.y = niveau + 0.0007;
  const f = 1 / (1 + 10 ** (9.1 - pH(versé)));
  liqMat.color.setRGB(0.81 + (0.80 - 0.81) * f, 0.89 + (0.05 - 0.89) * f, 0.96 + (0.45 - 0.96) * f);
  liqMat.opacity = 0.5 + 0.35 * f;
  robinet.rotation.z = ouvert ? Math.PI / 2 : 0; // fermé : clé horizontale ; ouvert : clé verticale, dans l'axe de la burette
}

/* =========================================================
   Interaction (souris, manettes, mains, regard + pincement)
   ========================================================= */
const ray = new T.Raycaster();
const cibles = [hitRob, ...boutons];
let tenuPar = null;
function debut(src) {
  const hit = ray.intersectObjects(cibles, false)[0];
  if (!hit) return;
  const o = hit.object, a = o.userData.action;
  if (o.userData.draw) { o.userData.draw(true); o.userData.flash = 0.18; }
  if (a === 'robinet' || a === 'verser') { ouvert = true; tenuPar = src; }
  else if (a === 'goutte') file += 1;
  else if (a === 'demi') file += 10;
  else if (a === 'acide') { iAcide = (iAcide + 1) % ACIDES.length; reset(); }
  else if (a === 'reset') reset();
  majVisuel();
}
function fin(src) { if (tenuPar === src) { ouvert = false; tenuPar = null; majVisuel(); } }

const ndc = new T.Vector2();
renderer.domElement.addEventListener('pointerdown', e => {
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ndc, camera); debut('souris');
});
addEventListener('pointerup', () => fin('souris'));
// molette : zoom (pour lire la burette hors casque)
renderer.domElement.addEventListener('wheel', e => {
  e.preventDefault();
  camera.fov = Math.min(70, Math.max(8, camera.fov * (e.deltaY > 0 ? 1.1 : 0.9)));
  camera.updateProjectionMatrix();
}, {passive: false});

const m4 = new T.Matrix4(), o3 = new T.Vector3(), d3 = new T.Vector3();
function rayonXR(e) {
  const pose = e.frame.getPose(e.inputSource.targetRaySpace, renderer.xr.getReferenceSpace());
  if (!pose) return false;
  m4.fromArray(pose.transform.matrix);
  o3.setFromMatrixPosition(m4); d3.set(0, 0, -1).transformDirection(m4);
  ray.set(o3, d3); return true;
}
for (let i = 0; i < 2; i++) {
  const c = renderer.xr.getController(i);
  c.add(new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3(0, 0, -1.5)]), new T.LineBasicMaterial({color: 0xd81b7a})));
  scene.add(c);
}
async function entrerXR() {
  try {
    log('xr', 'demande de session immersive-vr');
    const s = await navigator.xr.requestSession('immersive-vr', {optionalFeatures: ['local-floor', 'hand-tracking']});
    log('xr', 'session ouverte, fonctionnalités : ' + (s.enabledFeatures ? [...s.enabledFeatures].join(', ') : 'n.c.'));
    let type = 'local-floor';
    try { await s.requestReferenceSpace('local-floor'); world.position.y = 0; }
    catch (_) { type = 'local'; world.position.y = -1.35; }
    log('xr', 'espace de référence : ' + type);
    renderer.xr.setReferenceSpaceType(type);
    await renderer.xr.setSession(s);
    s.addEventListener('inputsourceschange', e => {
      for (const i of e.added) log('xr', '+ entrée ' + i.targetRayMode + ' ' + (i.handedness || '') + ' [' + (i.profiles || []).join(', ') + ']' + (i.hand ? ' main' : ''));
    });
    s.addEventListener('selectstart', e => {
      const ok = rayonXR(e);
      const hit = ok && ray.intersectObjects(cibles, false)[0];
      log('xr', 'pincement ' + e.inputSource.targetRayMode + ' → ' + (!ok ? 'pose introuvable' : hit ? hit.object.userData.action : 'rien touché'));
      if (ok) debut(e.inputSource);
    });
    s.addEventListener('selectend', e => fin(e.inputSource));
    s.addEventListener('end', () => { log('xr', 'session terminée'); world.position.y = 0; ouvert = false; btnXR.textContent = 'Entrer dans le labo (VR)'; });
    btnXR.textContent = 'Session en cours…';
  } catch (err) {
    log('ERREUR', 'session refusée : ' + err.name + ' — ' + err.message);
    document.getElementById('info').textContent = 'Session refusée : ' + err.message;
  }
}
btnXR.addEventListener('click', entrerXR);

/* =========================================================
   Boucle
   ========================================================= */
function taille() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
const ro = new ResizeObserver(taille); ro.observe(stage); taille();
const horloge = new T.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(horloge.getDelta(), 0.05);
  barreau.rotation.y += dt * 9;
  if (ouvert || file > 0) {
    tGoutte -= dt;
    if (tGoutte <= 0) {
      if (lancerGoutte()) { if (!ouvert && file > 0) file--; } else { file = 0; ouvert = false; }
      tGoutte = file > 0 && !ouvert ? 0.06 : 0.12;
    }
  }
  let change = false;
  for (let i = gouttes.length - 1; i >= 0; i--) {
    const d = gouttes[i];
    d.userData.v += 9.8 * dt * 0.25; d.position.y -= d.userData.v * dt;
    if (d.position.y <= surface()) {
      world.remove(d); gouttes.splice(i, 1); enVol -= DROP; versé = Math.round((versé + DROP) * 100) / 100;
      points.push([versé, pH(versé)]); change = true;
    }
  }
  for (const b of boutons) if (b.userData.flash > 0) { b.userData.flash -= dt; if (b.userData.flash <= 0) b.userData.draw(false); }
  majVisuel();
  if (change) drawPanel();
  renderer.render(scene, camera);
});
reset();
log('info', 'Scène construite');
window.labo = {camera, verser: n => { file += n; }, ouvrir: v => { ouvert = v; }, fixer: v => { versé = v; points.push([v, pH(v)]); drawPanel(); }, etat: () => ({versé, enVol, file, gouttes: gouttes.length})};
}
