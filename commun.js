/* Socle commun des labos : rendu, salle, interaction (souris, manettes, mains, regard + pincement), menus */
window.LAB = (() => {
const T = THREE;
const stage = document.getElementById('stage');
const btnXR = document.getElementById('xr');
const fr = (x, d) => x.toFixed(d).replace('.', ',');

/* ---------------- Rendu ---------------- */
const renderer = new T.WebGLRenderer({antialias: true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.toneMapping = T.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.xr.enabled = true;
stage.appendChild(renderer.domElement);
const ANISO = renderer.capabilities.getMaxAnisotropy();

const scene = new T.Scene();
scene.background = new T.Color(0xd9d4cc);
const camera = new T.PerspectiveCamera(58, 1, 0.01, 60);
camera.rotation.order = 'YXZ';
const monde = new T.Group(); scene.add(monde);
const salle = new T.Group(); monde.add(salle);
const fixes = new T.Group(); monde.add(fixes);
let labG = new T.Group(); monde.add(labG);

// reflets : environnement de type studio (RoomEnvironment), plus réaliste qu'une pièce dessinée
{
  const pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new T.RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
}
scene.add(new T.HemisphereLight(0xfff4e6, 0x7d7368, 0.9));
const soleil = new T.DirectionalLight(0xffdcb0, 2.6);
soleil.position.set(-4.6, 3.3, 0.9);
soleil.castShadow = true;
soleil.shadow.mapSize.set(2048, 2048);
Object.assign(soleil.shadow.camera, {left: -2.4, right: 2.4, top: 2, bottom: -2, near: 0.5, far: 10});
soleil.shadow.bias = -0.0004; soleil.shadow.normalBias = 0.015;
soleil.target.position.set(0.3, 0.9, -0.5);
scene.add(soleil, soleil.target);
const plafond = new T.DirectionalLight(0xfff3e6, 1.1);
plafond.position.set(0.5, 3, 1.5); scene.add(plafond);

/* ---------------- Matériaux et aides ---------------- */
const std = (c, r = 0.6, m = 0, o = {}) => new T.MeshStandardMaterial(Object.assign({color: c, roughness: r, metalness: m}, o));
const verre = new T.MeshPhysicalMaterial({color: 0xf6f9fc, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.22, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.8, depthWrite: false, side: T.DoubleSide});
const chrome = std(0xd8dadc, 0.14, 1);
const partages = new Set([verre, chrome]);
function add(g, m, x = 0, y = 0, z = 0, parent = labG) {
  const o = new T.Mesh(g, m); o.position.set(x, y, z);
  o.castShadow = !m.transparent; o.receiveShadow = true;
  if (m === verre) o.renderOrder = 3;
  parent.add(o); return o;
}
function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = ANISO;
  t.userData = {c, g: c.getContext('2d')}; return t;
}
const lathe = (pts, seg = 48) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), seg);
function imprime(r, h, arc, t, x, y, z, parent = labG) {
  const g = new T.CylinderGeometry(r, r, h, 48, 1, true, -arc / 2, arc);
  return add(g, std(0xffffff, 0.55, 0, {map: t, alphaTest: 0.35}), x, y, z, parent);
}
function tube(pts, r, m, parent = labG, seg = 48) {
  return add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : new T.Vector3(...p))), seg, r, 10), m, 0, 0, 0, parent);
}
function boisTex(base = [196, 150, 98], rep = [1, 1]) {
  const t = tex(512, 512, (g) => {
    g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 2) {
      const v = Math.sin(y * 0.09 + Math.sin(y * 0.013) * 4) * 0.5 + Math.sin(y * 0.41) * 0.2;
      g.fillStyle = `rgba(${v > 0 ? '90,55,25' : '255,235,200'},${Math.abs(v) * 0.16})`; g.fillRect(0, y, 512, 2);
    }
    for (let k = 0; k < 6; k++) { const y = Math.random() * 512; g.fillStyle = 'rgba(80,45,20,.12)'; g.fillRect(0, y, 512, 1 + Math.random() * 2); }
  });
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); return t;
}
const bois = (base, rep, r = 0.55) => { const t = boisTex(base, rep); return std(0xffffff, r, 0, {map: t, bumpMap: t, bumpScale: 0.6}); };
let _grain = null;
function grain() {
  if (_grain) return _grain;
  _grain = tex(256, 256, (g) => { const d = g.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = 118 + Math.random() * 20; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); });
  _grain.colorSpace = T.NoColorSpace; _grain.wrapS = _grain.wrapT = T.RepeatWrapping; _grain.repeat.set(12, 6); return _grain;
}
// métal brossé (rugosité et relief directionnels)
let _brosse = null;
function brosse() {
  if (_brosse) return _brosse;
  _brosse = tex(512, 64, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let k = 0; k < 900; k++) { const v = 100 + Math.random() * 60; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(Math.random() * w, Math.random() * h, 40 + Math.random() * 200, 1); } });
  _brosse.colorSpace = T.NoColorSpace; _brosse.wrapS = _brosse.wrapT = T.RepeatWrapping; return _brosse;
}
const metal = (c, r = 0.32) => std(c, r, 1, {roughnessMap: brosse(), bumpMap: brosse(), bumpScale: 0.15});
// ombre de contact douce sous un objet
let _ombre = null;
function ombre(x, y, z, w, d, parent = labG, force = 0.45) {
  if (!_ombre) _ombre = tex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 8, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const m = new T.MeshBasicMaterial({map: _ombre, transparent: true, opacity: force, depthWrite: false, color: 0x000000, polygonOffset: true, polygonOffsetFactor: -2});
  const o = new T.Mesh(new T.PlaneGeometry(w, d), m); o.rotation.x = -Math.PI / 2; o.position.set(x, y + 0.0015, z); o.renderOrder = 0; parent.add(o); return o;
}

/* ---------------- Salle (commune aux labos) ---------------- */
{
  const S = salle;
  const lino = tex(512, 512, (g) => {
    g.fillStyle = '#9d9890'; g.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 2600; k++) { const v = Math.random(); g.fillStyle = v < 0.5 ? 'rgba(120,100,80,.14)' : 'rgba(250,240,225,.16)'; g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2); }
    g.strokeStyle = 'rgba(110,95,78,.35)'; g.lineWidth = 2; g.strokeRect(0, 0, 512, 512);
  });
  lino.wrapS = lino.wrapT = T.RepeatWrapping; lino.repeat.set(10, 10);
  add(new T.PlaneGeometry(14, 14), std(0xffffff, 0.55, 0, {map: lino, bumpMap: lino, bumpScale: 0.3}), 0, 0, 1, S).rotation.x = -Math.PI / 2;
  const mur = add(new T.BoxGeometry(7, 3, 4.35), std(0xe2ddd4, 0.9, 0, {side: T.BackSide, bumpMap: grain(), bumpScale: 0.4}), 0, 1.5, 1.225, S);
  mur.castShadow = false;
  // crédence carrelée derrière les paillasses
  const fai = tex(512, 512, (g) => {
    g.fillStyle = '#c9c6c0'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 238 + Math.round(Math.random() * 10); g.fillStyle = `rgb(${v},${v - 2},${v - 6})`; g.fillRect(i * 128 + 3, j * 128 + 3, 122, 122); }
  });
  fai.wrapS = fai.wrapT = T.RepeatWrapping; fai.repeat.set(7 / 0.6, 1.5 / 0.6);
  add(new T.PlaneGeometry(7, 1.5), std(0xffffff, 0.22, 0, {map: fai, bumpMap: fai, bumpScale: 0.5}), 0, 0.75, -0.944, S).castShadow = false;
  add(new T.BoxGeometry(7, 0.03, 0.03), bois([150, 100, 60], [8, 1]), 0, 1.51, -0.935, S);
  // plinthe
  add(new T.BoxGeometry(6.98, 0.1, 0.015), bois([120, 80, 48], [8, 1]), 0, 0.05, 3.39, S);
  // fenêtre ensoleillée (mur de gauche)
  const vue = tex(1024, 640, (g, w, h) => {
    const ciel = g.createLinearGradient(0, 0, 0, h); ciel.addColorStop(0, '#8fbce6'); ciel.addColorStop(0.55, '#d7e6ef'); ciel.addColorStop(0.75, '#f6dfbe'); ciel.addColorStop(1, '#e9c99a');
    g.fillStyle = ciel; g.fillRect(0, 0, w, h);
    g.fillStyle = '#a7b6a5'; g.beginPath(); g.moveTo(0, 430); for (let x = 0; x <= w; x += 32) g.lineTo(x, 400 - 70 * Math.sin(x / 210) - 30 * Math.sin(x / 67)); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    g.fillStyle = '#7d9479'; g.beginPath(); g.moveTo(0, 520); for (let x = 0; x <= w; x += 24) g.lineTo(x, 490 - 25 * Math.sin(x / 120 + 1)); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    for (let k = 0; k < 9; k++) { const x = 60 + k * 115 + Math.random() * 40, y = 500 + Math.random() * 30; g.fillStyle = '#4f6b4c'; g.beginPath(); g.moveTo(x, y - 90); g.lineTo(x + 26, y); g.lineTo(x - 26, y); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.75)'; for (const [x, y, r] of [[220, 120, 40], [260, 110, 55], [305, 125, 38], [700, 80, 30], [735, 72, 42]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  });
  const fen = add(new T.PlaneGeometry(1.8, 1.25), new T.MeshBasicMaterial({map: vue, toneMapped: false}), -3.49, 1.62, 0.9, S);
  fen.rotation.y = Math.PI / 2; fen.castShadow = false;
  const cadre = std(0xf7f3ec, 0.4);
  for (const [w, h, y, z] of [[0.07, 1.39, 1.62, 0.0], [0.07, 1.39, 1.62, 1.8], [1.87, 0.07, 2.28, 0.9], [0.05, 1.25, 1.62, 0.9], [1.87, 0.05, 1.62, 0.9]]) add(new T.BoxGeometry(0.06, h, w === 0.05 ? 0.05 : w), cadre, -3.47, y, z, S).rotation.y = 0;
  add(new T.BoxGeometry(0.22, 0.04, 2.0), bois([170, 120, 75], [3, 1]), -3.39, 0.98, 0.9, S);
  // plante sur l'appui de fenêtre
  add(lathe([[0, 0], [0.07, 0], [0.095, 0.16], [0.1, 0.17]], 24), std(0xb5623a, 0.8), -3.38, 1.0, 1.45, S);
  const feuille = std(0x4f7d3a, 0.6);
  for (let k = 0; k < 14; k++) {
    const f = add(new T.SphereGeometry(0.05, 10, 6), feuille, -3.38, 1.2 + Math.random() * 0.12, 1.45, S);
    f.scale.set(0.35, 1.8, 0.12); f.rotation.set((Math.random() - 0.5) * 1.2, k * 0.9, (Math.random() - 0.5) * 1.2);
    f.position.x += Math.sin(k * 0.9) * 0.05; f.position.z += Math.cos(k * 0.9) * 0.05;
  }
  // affiche : classification périodique
  const P = ['H 1 1|He 1 18', 'Li 2 1|Be 2 2|B 2 13|C 2 14|N 2 15|O 2 16|F 2 17|Ne 2 18', 'Na 3 1|Mg 3 2|Al 3 13|Si 3 14|P 3 15|S 3 16|Cl 3 17|Ar 3 18'];
  const ligne = (p, s) => s.split(' ').map((x, i) => x + ' ' + p + ' ' + (i + 1)).join('|');
  P.push(ligne(4, 'K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr'), ligne(5, 'Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe'), ligne(6, 'Cs Ba La Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn'), ligne(7, 'Fr Ra Ac Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'));
  const tp = tex(1600, 1000, (g, w, h) => {
    g.fillStyle = '#fbf6ec'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3b2f25'; g.font = 'bold 58px Georgia,serif'; g.textAlign = 'center'; g.fillText('Classification périodique des éléments', w / 2, 90);
    const cw = 82, ch = 104, x0 = (w - 18 * cw) / 2, y0 = 150;
    for (const el of P.join('|').split('|')) {
      const [s, p, c] = el.split(' '); const col = +c, per = +p;
      const fond = col <= 2 ? '#d9cfc4' : col <= 12 ? '#e4ddd2' : col === 18 ? '#cfd6de' : '#dfe3da';
      g.fillStyle = fond; g.fillRect(x0 + (col - 1) * cw + 2, y0 + (per - 1) * ch + 2, cw - 4, ch - 4);
      g.fillStyle = '#2a2420'; g.font = '600 38px Inter, system-ui, sans-serif'; g.fillText(s, x0 + (col - 0.5) * cw, y0 + (per - 0.5) * ch + 14);
    }
  });
  add(new T.PlaneGeometry(1.28, 0.8), std(0xffffff, 0.75, 0, {map: tp}), -2.3, 2.15, -0.94, S).castShadow = false;
  add(new T.BoxGeometry(1.32, 0.84, 0.015), bois([110, 72, 42], [2, 1]), -2.3, 2.15, -0.948, S);
  // affiche sécurité
  const ts = tex(600, 840, (g, w, h) => {
    g.fillStyle = '#fffdf7'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f5fa8'; g.fillRect(0, 0, w, 150);
    g.fillStyle = '#fff'; g.font = '600 54px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('Au laboratoire', w / 2, 95);
    [['Blouse', 260], ['Lunettes', 450], ['Gants adaptés', 640]].forEach(([t, y]) => {
      g.fillStyle = '#1f5fa8'; g.beginPath(); g.arc(130, y, 70, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(130, y, 30, 0, 7); g.fill();
      g.fillStyle = '#2a2420'; g.font = '600 50px Inter, system-ui, sans-serif'; g.textAlign = 'left'; g.fillText(t, 230, y + 16);
    });
    g.font = '30px Inter, system-ui, sans-serif'; g.fillStyle = '#6b5d50'; g.textAlign = 'center'; g.fillText('Port obligatoire', w / 2, 790);
  });
  add(new T.PlaneGeometry(0.5, 0.7), std(0xffffff, 0.75, 0, {map: ts}), 2.85, 2.0, -0.94, S).castShadow = false;
  // porte (mur de droite)
  add(new T.BoxGeometry(0.05, 2.05, 0.92), bois([150, 98, 58], [1, 2]), 3.48, 1.025, 1.9, S);
  add(new T.SphereGeometry(0.03, 16, 12), chrome, 3.44, 1.0, 1.55, S);
  // plafonniers
  const neon = new T.MeshBasicMaterial({color: 0xfff6e6, toneMapped: false});
  for (const x of [-2, 0, 2]) for (const z of [-0.2, 1.8]) add(new T.PlaneGeometry(1.2, 0.3), neon, x, 2.99, z, S).rotation.x = Math.PI / 2;
}
// horloge (heure réelle)
const hTex = tex(512, 512, () => {});
function dessineHorloge() {
  const g = hTex.userData.g, d = new Date();
  g.clearRect(0, 0, 512, 512); g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(256, 256, 240, 0, 7); g.fill();
  g.lineWidth = 18; g.strokeStyle = '#4a3a2c'; g.stroke();
  g.fillStyle = '#2a2420'; for (let k = 0; k < 60; k++) { const a = k / 60 * 2 * Math.PI, L = k % 5 ? 14 : 34; g.save(); g.translate(256, 256); g.rotate(a); g.fillRect(-(k % 5 ? 2 : 5), -222, k % 5 ? 4 : 10, L); g.restore(); }
  const aig = (a, L, w) => { g.save(); g.translate(256, 256); g.rotate(a); g.fillRect(-w / 2, -L, w, L + 26); g.restore(); };
  const m = d.getMinutes(), h = d.getHours() % 12;
  aig((h + m / 60) / 12 * 2 * Math.PI, 130, 16); aig(m / 60 * 2 * Math.PI, 195, 10);
  g.beginPath(); g.arc(256, 256, 14, 0, 7); g.fill();
  hTex.needsUpdate = true;
}
dessineHorloge(); setInterval(dessineHorloge, 30000);
add(new T.CircleGeometry(0.17, 48), std(0xffffff, 0.5, 0, {map: hTex, transparent: true}), 0, 2.45, -0.935, salle).castShadow = false;

/* ---------------- Cibles et interfaces ---------------- */
let cibles = [];
const cFixes = [];
function cible(obj, down, up, fixe) { obj.userData.c = {down, up}; (fixe ? cFixes : cibles).push(obj); return obj; }
// grille de commandes sobre (façon instrument) dessinée sur une seule surface ; socle : boîtier physique derrière
const UI = {fond: 'rgba(20,24,28,0.94)', bord: 'rgba(255,255,255,0.10)', case: 'rgba(255,255,255,0.055)', presse: 'rgba(255,255,255,0.24)', txt: '#e7ebee', sous: '#9aa5ae', acc: '#f0a43a', danger: '#ff8f7a', police: 'Inter, system-ui, sans-serif'};
function grille({cols = 1, rows = 1, w, h, cells, parent = labG, titre = null, pw = 260, ph = 92, fixe = false, socle = false}) {
  const th = titre ? 64 : 0, W = cols * pw, H = rows * ph + th;
  const t = tex(W, H, () => {}); const g = t.userData.g;
  const m = add(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({map: t, transparent: true, toneMapped: false}), 0, 0, 0, parent);
  m.castShadow = false;
  if (socle) { const b = add(new T.BoxGeometry(w + 0.03, h + 0.03, 0.035), std(0x2a2e33, 0.45, 0.4), 0, 0, -0.019, m); b.castShadow = true; }
  let flash = -1;
  const val = (v) => typeof v === 'function' ? v() : v;
  const rr = (x, y, ww, hh, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, ww, hh, r) : g.rect(x, y, ww, hh); };
  function maj() {
    g.clearRect(0, 0, W, H);
    g.fillStyle = UI.fond; rr(0, 0, W, H, 18); g.fill(); g.strokeStyle = UI.bord; g.lineWidth = 2; g.stroke();
    if (titre) {
      g.fillStyle = UI.sous; g.font = `500 26px ${UI.police}`; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillText(String(val(titre)).toUpperCase(), 22, th / 2 + 2);
      g.fillStyle = UI.bord; g.fillRect(16, th - 2, W - 32, 2);
    }
    cells.forEach((c, i) => {
      if (!c) return;
      const x = (i % cols) * pw, y = th + Math.floor(i / cols) * ph, on = c.on && c.on();
      g.fillStyle = i === flash ? UI.presse : UI.case; rr(x + 8, y + 8, pw - 16, ph - 16, 10); g.fill();
      if (on) { g.strokeStyle = UI.acc; g.lineWidth = 2.5; g.stroke(); g.fillStyle = UI.acc; g.beginPath(); g.arc(x + 26, y + ph / 2, 6, 0, 7); g.fill(); }
      g.fillStyle = c.danger ? UI.danger : UI.txt; g.textAlign = 'center'; g.textBaseline = 'middle';
      const lignes = String(val(c.t)).split('\n'); const fs = lignes.length > 1 ? 25 : 29;
      lignes.forEach((l, k) => { g.font = `${k === 0 ? 600 : 400} ${fs}px ${UI.police}`; if (k > 0) g.fillStyle = on ? UI.acc : UI.sous; g.fillText(l, x + pw / 2 + (on ? 8 : 0), y + ph / 2 + (k - (lignes.length - 1) / 2) * (fs + 6)); });
    });
    t.needsUpdate = true;
  }
  const tenus = new Map();
  cible(m, (src, hit) => {
    if (!hit.uv) return;
    const yy = (1 - hit.uv.y) * H - th; if (yy < 0) return;
    const i = Math.floor(hit.uv.x * cols) + Math.floor(yy / ph) * cols, c = cells[i];
    if (!c || !c.down) return;
    flash = i; c.down(src); tenus.set(src, c); maj();
    setTimeout(() => { flash = -1; maj(); }, 160);
  }, (src) => { const c = tenus.get(src); tenus.delete(src); if (c && c.up) { c.up(src); maj(); } }, fixe);
  maj();
  m.userData.maj = maj;
  return m;
}
// panneau de texte (canvas) mis à jour à la demande
function panneau(w, h, pw, ph, parent = labG) {
  const t = tex(pw, ph, () => {});
  const m = add(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({map: t, toneMapped: false}), 0, 0, 0, parent);
  m.castShadow = false; m.userData.g = t.userData.g; m.userData.t = t;
  return m;
}

// journal dans le casque : masqué par défaut, affiché en cas d'erreur ou à la demande
const jour = panneau(0.4, 0.22, 1024, 560, fixes);
jour.visible = false;
function drawLog() {
  const lx = jour.userData.g;
  lx.fillStyle = '#14181c'; lx.fillRect(0, 0, 1024, 560);
  lx.fillStyle = '#9aa5ae'; lx.font = '500 28px Inter, system-ui, sans-serif'; lx.fillText('JOURNAL (' + journal.length + ')', 24, 46);
  lx.font = '23px ui-monospace, Menlo, monospace';
  const lignes = [];
  for (const l of journal.slice(-14)) { let s = l; while (s.length > 72) { lignes.push(s.slice(0, 72)); s = '   ' + s.slice(72); } lignes.push(s); }
  lignes.slice(-15).forEach((l, i) => { lx.fillStyle = /ERREUR|error/.test(l) ? '#ff8f7a' : /warn/.test(l) ? '#f0c060' : '#c9d1d7'; lx.fillText(l, 24, 92 + i * 31); });
  jour.userData.t.needsUpdate = true;
  if (/ERREUR/.test(journal[journal.length - 1] || '')) jour.visible = true;
}
window.onJournal = drawLog; drawLog();

/* ---------------- Labos et menus ---------------- */
const LABS = {}; let cur = null, nomCur = '';
const btnMenu = grille({cols: 1, rows: 1, w: 0.17, h: 0.055, pw: 300, ph: 96, parent: fixes, fixe: true, cells: [{t: 'Menu', down: () => ouvrirMenu3D()}]});
let menu3D = null;
function ouvrirMenu3D() {
  fermerMenu3D();
  const noms = Object.keys(LABS);
  menu3D = grille({cols: 1, rows: noms.length + 2, w: 0.42, h: 0.082 * (noms.length + 2) + 0.05, parent: fixes, fixe: true, titre: 'Labos', pw: 560, ph: 100,
    cells: [...noms.map(n => ({t: LABS[n].titre, on: () => n === nomCur, down: () => { fermerMenu3D(); charger(n); }})),
      {t: jour.visible ? 'Masquer le journal' : 'Afficher le journal', down: () => { jour.visible = !jour.visible; fermerMenu3D(); }},
      {t: 'Fermer', down: () => fermerMenu3D()}]});
  const cam = renderer.xr.isPresenting ? renderer.xr.getCamera() : camera;
  const p = new T.Vector3(), d = new T.Vector3();
  cam.getWorldPosition(p); cam.getWorldDirection(d); d.y = 0; d.normalize();
  const pos = p.clone().addScaledVector(d, 0.75); pos.y = p.y - 0.12;
  monde.worldToLocal(pos); menu3D.position.copy(pos);
  menu3D.rotation.y = Math.atan2(-d.x, -d.z);
}
function fermerMenu3D() {
  if (!menu3D) return;
  const i = cFixes.indexOf(menu3D); if (i >= 0) cFixes.splice(i, 1);
  fixes.remove(menu3D); menu3D.geometry.dispose(); menu3D.material.map.dispose(); menu3D.material.dispose(); menu3D = null;
}
function liberer(o) {
  o.traverse(n => {
    if (n.geometry) n.geometry.dispose();
    if (n.material) for (const m of [].concat(n.material)) { if (partages.has(m)) continue; if (m.map) m.map.dispose(); m.dispose(); }
  });
}
const yawPitch = {yaw: 0, pitch: 0};
function vue(v) {
  camera.position.set(...v.pos); camera.fov = v.fov || 58; camera.updateProjectionMatrix();
  camera.lookAt(...v.look); yawPitch.yaw = camera.rotation.y; yawPitch.pitch = camera.rotation.x;
}
function charger(nom) {
  if (!LABS[nom]) return;
  if (cur && cur.quitter) cur.quitter();
  monde.remove(labG); liberer(labG);
  labG = new T.Group(); monde.add(labG); cibles = []; tenus.clear();
  cur = LABS[nom]; nomCur = nom;
  cur.construire(API);
  if (!renderer.xr.isPresenting) vue(cur.vue);
  document.title = cur.titre + ' · Labo virtuel';
  const h1 = document.getElementById('titre'); if (h1) h1.textContent = cur.titre;
  const hint = document.getElementById('hint'); if (hint) hint.textContent = cur.aide || '';
  try { history.replaceState(null, '', '#' + nom); } catch (_) {}
  document.querySelectorAll('[data-lab]').forEach(b => b.classList.toggle('actif', b.dataset.lab === nom));
  log('info', 'Labo chargé : ' + cur.titre);
}

/* ---------------- Interaction ---------------- */
const ray = new T.Raycaster();
const tenus = new Map();
function viser() { return ray.intersectObjects(cibles.concat(cFixes), false)[0]; }
function debut(src) {
  const hit = viser();
  if (!hit) return null;
  const c = hit.object.userData.c;
  tenus.set(src, hit.object);
  if (c.down) c.down(src, hit);
  return hit;
}
function fin(src) {
  const o = tenus.get(src); tenus.delete(src);
  if (o && o.userData.c && o.userData.c.up) o.userData.c.up(src);
}
// souris / tactile : clic sur un objet, sinon glisser pour tourner la tête ; molette pour zoomer
const ndc = new T.Vector2(); let drag = null;
renderer.domElement.addEventListener('pointerdown', e => {
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ndc, camera);
  if (!debut('souris')) drag = {x: e.clientX, y: e.clientY, yaw: yawPitch.yaw, pitch: yawPitch.pitch};
});
addEventListener('pointermove', e => {
  if (!drag) return;
  yawPitch.yaw = drag.yaw + (e.clientX - drag.x) * 0.004 * camera.fov / 58;
  yawPitch.pitch = Math.max(-1.2, Math.min(1.2, drag.pitch + (e.clientY - drag.y) * 0.004 * camera.fov / 58));
  camera.rotation.set(yawPitch.pitch, yawPitch.yaw, 0);
});
addEventListener('pointerup', () => { drag = null; fin('souris'); });
renderer.domElement.addEventListener('wheel', e => {
  e.preventDefault();
  camera.fov = Math.min(75, Math.max(6, camera.fov * (e.deltaY > 0 ? 1.1 : 0.9)));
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
  c.add(new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3(0, 0, -1.5)]), new T.LineBasicMaterial({color: 0xd2691e})));
  scene.add(c);
}
async function entrerXR() {
  try {
    log('xr', 'demande de session immersive-vr');
    const s = await navigator.xr.requestSession('immersive-vr', {optionalFeatures: ['local-floor', 'hand-tracking']});
    log('xr', 'session ouverte, fonctionnalités : ' + (s.enabledFeatures ? [...s.enabledFeatures].join(', ') : 'n.c.'));
    let type = 'local-floor';
    try { await s.requestReferenceSpace('local-floor'); monde.position.y = 0; }
    catch (_) { type = 'local'; monde.position.y = -1.35; }
    log('xr', 'espace de référence : ' + type);
    renderer.xr.setReferenceSpaceType(type);
    await renderer.xr.setSession(s);
    s.addEventListener('inputsourceschange', e => {
      for (const i of e.added) log('xr', '+ entrée ' + i.targetRayMode + ' ' + (i.handedness || '') + ' [' + (i.profiles || []).join(', ') + ']' + (i.hand ? ' main' : ''));
    });
    s.addEventListener('selectstart', e => {
      const ok = rayonXR(e);
      const hit = ok && debut(e.inputSource);
      log('xr', 'pincement → ' + (!ok ? 'pose introuvable' : hit ? (hit.object.name || 'objet') : 'rien touché'));
    });
    s.addEventListener('selectend', e => fin(e.inputSource));
    s.addEventListener('end', () => { log('xr', 'session terminée'); monde.position.y = 0; tenus.clear(); btnXR.textContent = 'Entrer dans le labo (VR)'; if (cur) vue(cur.vue); });
    btnXR.textContent = 'Session en cours…';
  } catch (err) {
    log('ERREUR', 'session refusée : ' + err.name + ' — ' + err.message);
    document.getElementById('info').textContent = 'Session refusée : ' + err.message;
  }
}
btnXR.addEventListener('click', entrerXR);

/* ---------------- Boucle ---------------- */
function taille() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
const ro = new ResizeObserver(taille); ro.observe(stage); taille();
const horloge = new T.Clock(); let tps = 0;
function demarrer(defaut) {
  const h = location.hash.slice(1);
  charger(LABS[h] ? h : defaut);
  renderer.setAnimationLoop(() => {
    const dt = Math.min(horloge.getDelta(), 0.05); tps += dt;
    if (cur && cur.maj) cur.maj(dt, tps);
    renderer.render(scene, camera);
  });
}
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (LABS[h] && h !== nomCur) charger(h); });

const API = {
  T, scene, renderer, camera, monde, fixes, fr,
  get labG() { return labG; },
  std, verre, chrome, bois, metal, ombre, grain, add, tex, lathe, imprime, tube, cible, grille, panneau, UI,
  placer(o, x, y, z, ry = 0, rx = 0) { o.position.set(x, y, z); o.rotation.set(rx, ry, 0); return o; },
  placerMenu(x, y, z, ry = 0, rx = 0) { API.placer(btnMenu, x, y, z, ry, rx); },
  placerJournal(x, y, z, ry = 0) { API.placer(jour, x, y, z, ry); },
  retirer(o) { const i = cibles.indexOf(o); if (i >= 0) cibles.splice(i, 1); if (o.parent) o.parent.remove(o); liberer(o); },
  enregistrer(nom, def) { LABS[nom] = def; }, charger, demarrer, labs: LABS,
  get nom() { return nomCur; }
};
return API;
})();
