/* Labo 2 : banc de pertes de charge dans des conduites GUNT HM 122, en manipulation libre */
LAB.enregistrer('hm122', {
  titre: 'Pertes de charge · HM 122',
  aide: 'Clic sur une vanne V1 à V6 pour l’ouvrir ou la fermer, sur une prise p pour y raccorder un flexible. Le pupitre commande la pompe, V10, V7, V8, V9, l’organe et le chrono. Glisser pour regarder, molette pour zoomer.',
  vue: {pos: [0.2, 1.7, 1.05], look: [0.2, 1.12, -0.8], fov: 66},
  construire(L) {
    const {T, std, verre, chrome, add, tex, lathe, tube, fr} = L;
    const G = L.labG;
    const M = make122();
    const g = 9.81, AATM = 10.33, TOP = 1.0, TT = 1.05;
    const clip = (x, a, b) => Math.max(a, Math.min(b, x));
    const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    const ST = {B1: 0, v9: true, chr: 0, chrRun: false, sprV: false, eOn: false, eZero: 0, eDead: false};
    let dirty = true, simT = 0, sprN = 0, selType = 'boisseau';
    const HOSE = {}; for (let i = 1; i <= 8; i++) HOSE['T' + i] = {tap: null, bub: true, e: 0}; HOSE.S = {tap: null, bub: true, e: 0}; HOSE.Ep = {tap: null, bub: true, e: 0}; HOSE.Em = {tap: null, bub: true, e: 0};
    const HNAME = k => k[0] === 'T' ? 'tube ' + k.slice(1) : k === 'S' ? 'tube-ressort' : k === 'Ep' ? 'indicateur (+)' : 'indicateur (−)';
    const ONAME = {boisseau: 'robinet à boisseau sphérique V11', siege: 'robinet à siège droit V12', fine: 'vanne de réglage fin V13'};
    const OCOURT = {boisseau: 'boisseau V11', siege: 'siège V12', fine: 'réglage fin V13'};
    const MS = {}; let msgsSales = true;
    const msg = (k, t, cls) => { const v = t ? t + '|' + cls : ''; if ((MS[k] || '') !== v) { MS[k] = v; msgsSales = true; } };

    /* ---------------- Matériaux ---------------- */
    const plaqueMat = L.metal(0xcfd2d5, 0.35);
    const cuivre = L.metal(0xc07a45, 0.26), galva = L.metal(0xa6aaad, 0.45), pvc = std(0x6f757b, 0.5);
    const laiton = std(0xbf9b4b, 0.34, 1), alu = L.metal(0xc3c7cb, 0.38), rouge = std(0xa8231b, 0.4), noir = std(0x1c1c1e, 0.5);
    const tole = std(0xdedcd6, 0.5, 0.05, {bumpMap: L.grain(), bumpScale: 0.15}), bleuMoteur = std(0x1f4a8a, 0.38, 0.25), inox = L.metal(0xc8ccd0, 0.28);

    /* ---------------- Géométrie du banc ---------------- */
    const ZP = -0.80, ROWY = [1.64, 1.50, 1.36, 1.22, 1.08, 0.94], XA = -1.45, XB = 1.28, xL = l => -1.1 + l;
    const RP = [0.014, 0.011, 0.0107, 0.014, 0.010, 0.011];
    const rPipe = (i, l) => i === 3 && l > 0.8 && l < 1.35 ? 0.009 : RP[i];
    function barreX(x1, x2, y, r, m, z = ZP) { const o = add(new T.CylinderGeometry(r, r, Math.abs(x2 - x1), 24), m, (x1 + x2) / 2, y, z); o.rotation.z = Math.PI / 2; return o; }
    function barreY(x, y1, y2, r, m, z = ZP) { return add(new T.CylinderGeometry(r, r, Math.abs(y2 - y1), 24), m, x, (y1 + y2) / 2, z); }
    // chemin en lignes droites avec coins arrondis
    function chemin(pts, rc) {
      const P = pts.map(p => new T.Vector3(...p)), C = new T.CurvePath();
      let cur = P[0].clone();
      for (let i = 1; i < P.length - 1; i++) {
        const a = P[i - 1], b = P[i], c = P[i + 1];
        const din = b.clone().sub(a).normalize(), dout = c.clone().sub(b).normalize();
        const r = Math.min(rc, b.distanceTo(a) / 2, b.distanceTo(c) / 2);
        const p1 = b.clone().addScaledVector(din, -r), p2 = b.clone().addScaledVector(dout, r);
        if (cur.distanceTo(p1) > 1e-5) C.add(new T.LineCurve3(cur.clone(), p1));
        C.add(new T.QuadraticBezierCurve3(p1, b.clone(), p2)); cur = p2;
      }
      C.add(new T.LineCurve3(cur, P[P.length - 1]));
      return C;
    }
    const conduite = (pts, r, m, rc = 0.04) => add(new T.TubeGeometry(chemin(pts, rc), 120, r, 14), m);

    // châssis, panneau, roues
    add(new T.BoxGeometry(3.06, 1.12, 0.02), tole, -0.135, 1.24, -0.87);
    for (const x of [-1.68, 1.41]) { add(new T.BoxGeometry(0.04, 1.75, 0.04), alu, x, 0.95, -0.87); add(new T.BoxGeometry(0.04, 0.04, 0.5), alu, x, 0.08, -0.65); for (const z of [-0.85, -0.45]) add(new T.CylinderGeometry(0.035, 0.035, 0.025, 20), noir, x, 0.035, z).rotation.x = Math.PI / 2; }
    add(new T.BoxGeometry(3.13, 0.04, 0.04), alu, -0.135, 1.81, -0.87);
    // réservoir B2
    add(new T.BoxGeometry(3.1, 0.36, 0.5), std(0x8f979e, 0.6), -0.05, 0.28, -0.62);
    add(new T.BoxGeometry(3.1, 0.01, 0.5), std(0x7b838a, 0.5), -0.05, 0.465, -0.62);
    // plaque de légende
    const leg = tex(2048, 128, (gg, w, h) => {
      gg.fillStyle = '#2f3a44'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#f2efe8'; gg.font = '600 30px Inter, system-ui, sans-serif';
      ['1 · cuivre 28 × 1 (d = 26 mm)', '2 · cuivre 22 × 1 (d = 20 mm)', '3 · acier galvanisé 1/2" (d = 16 mm)', '4 · rétrécissement / élargissement', '5 · organe de tuyauterie (d = 16 mm)', '6 · coudes grand et petit rayon'].forEach((t, i) => gg.fillText(t, 30 + (i % 3) * 680, i < 3 ? 52 : 104));
    });
    add(new T.PlaneGeometry(2.4, 0.15), std(0xffffff, 0.6, 0, {map: leg}), 0.0, 0.76, -0.858);
    const plaque = tex(512, 128, (gg, w, h) => { gg.fillStyle = '#c8102e'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#fff'; gg.font = '600 64px Inter, system-ui, sans-serif'; gg.fillText('GUNT', 24, 86); gg.font = '600 44px Inter, system-ui, sans-serif'; gg.fillText('HM 122', 250, 84); });
    add(new T.PlaneGeometry(0.26, 0.065), std(0xffffff, 0.5, 0, {map: plaque}), 1.15, 1.765, -0.858);

    // collecteurs
    barreY(XA, 0.90, 1.74, 0.016, galva); barreY(XB, 0.90, 1.74, 0.016, galva);
    // numéros des portions
    ROWY.forEach((y, i) => etiquette('Portion ' + (i + 1), -1.56, y + 0.03, -0.857, 0.03));

    // les six portions
    M.S.forEach((s, i) => {
      const y = ROWY[i], m = i === 2 ? galva : i === 4 ? std(0x9aa0a4, 0.4, 0.6) : cuivre, r = RP[i];
      if (i === 3) {
        barreX(XA, xL(0.79), y, 0.014, m); barreX(xL(0.81), xL(1.34), y, 0.009, m); barreX(xL(1.36), XB, y, 0.014, m);
        for (const [x, sgn] of [[xL(0.80), 1], [xL(1.35), -1]]) { const c = add(new T.CylinderGeometry(0.009, 0.014, 0.02, 24), m, x, y, ZP); c.rotation.z = sgn * Math.PI / 2; }
      } else if (i === 5) {
        const a = xL(0.76), b = xL(0.86), c = xL(1.31), d = xL(1.41), dy = 0.06;
        add(new T.TubeGeometry(chemin([[XA, y, ZP], [a, y, ZP], [a + 0.025, y - dy, ZP], [b - 0.025, y - dy, ZP], [b, y, ZP], [c, y, ZP]], 0.025), 160, r, 14), m);
        add(new T.TubeGeometry(chemin([[c - 0.001, y, ZP], [c + 0.005, y, ZP], [c + 0.005, y - dy, ZP], [d - 0.005, y - dy, ZP], [d - 0.005, y, ZP], [XB, y, ZP]], 0.012), 160, r, 14), m);
      } else if (i === 4) {
        barreX(XA, -0.045, y, r, m); barreX(0.045, XB, y, r, m);
        for (const x of [-0.05, 0.05]) { const n = add(new T.CylinderGeometry(0.017, 0.017, 0.018, 6), laiton, x, y, ZP); n.rotation.z = Math.PI / 2; }
      } else barreX(XA, XB, y, r, m);
    });

    L.ombre(-0.05, 0, -0.62, 3.4, 0.8, G, 0.55); L.ombre(-1.92, 0, -0.6, 0.45, 0.45, G, 0.5); L.ombre(2.02, 0, -0.68, 0.55, 0.45, G, 0.4); L.ombre(2.62, 0, -0.42, 0.75, 0.65, G, 0.35);
    /* ---------------- Robinets d'arrêt V1 à V6 ---------------- */
    const leviers = [];
    function etiquette(txt, x, y, z, w = 0.05, parent = G) {
      const cw = Math.max(120, 36 + 25 * txt.length), hh = w * 0.42, ww = hh * cw / 72;
      const t = tex(cw, 72, (gg) => { gg.fillStyle = '#d4d7da'; gg.fillRect(0, 0, cw, 72); gg.fillStyle = '#23272b'; gg.font = '600 42px Inter, system-ui, sans-serif'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText(txt, cw / 2, 38); });
      add(new T.BoxGeometry(ww + 0.004, hh + 0.004, 0.002), plaqueMat, x, y, z - 0.0012, parent);
      const o = add(new T.PlaneGeometry(ww, hh), std(0xffffff, 0.45, 0.3, {map: t}), x, y, z + 0.0002, parent); o.castShadow = false; return o;
    }
    function robinetBoisseau(x, y, z, parent = G) {
      add(new T.SphereGeometry(0.019, 20, 14), laiton, x, y, z, parent);
      const n = add(new T.CylinderGeometry(0.016, 0.016, 0.05, 6), laiton, x, y, z, parent); n.rotation.z = Math.PI / 2;
      add(new T.CylinderGeometry(0.005, 0.005, 0.02, 10), chrome, x, y + 0.022, z, parent);
      const piv = new T.Group(); piv.position.set(x, y + 0.033, z); parent.add(piv);
      const l = add(new T.BoxGeometry(0.09, 0.007, 0.016), rouge, 0.035, 0, 0, piv);
      return piv;
    }
    ROWY.forEach((y, i) => {
      const piv = robinetBoisseau(-1.32, y, ZP);
      leviers.push(piv);
      etiquette('V' + (i + 1), -1.32, y - 0.04, ZP + 0.02);
      const hit = add(new T.SphereGeometry(0.05, 10, 8), new T.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}), -1.32, y + 0.01, ZP + 0.01);
      hit.castShadow = false; hit.name = 'V' + (i + 1);
      L.cible(hit, () => { M.v[i] = !M.v[i]; dirty = true; majVannes(); log('banc', 'V' + (i + 1) + (M.v[i] ? ' ouverte' : ' fermée')); });
    });

    /* ---------------- Prises de pression ---------------- */
    const PRISE = {};
    M.S.forEach((s, i) => s.L.forEach((l, k) => {
      const id = `${s.n}.${k + 1}`, x = xL(l), y = ROWY[i], rc = rPipe(i, l) + 0.006;
      const c = add(new T.CylinderGeometry(rc, rc, 0.022, 24), laiton, x, y, ZP); c.rotation.z = Math.PI / 2; c.name = 'prise ' + id;
      add(new T.CylinderGeometry(0.003, 0.003, 0.02, 10), laiton, x, y + rc + 0.008, ZP);
      const t = tex(160, 72, () => {});
      const lab = add(new T.PlaneGeometry(0.05, 0.0225), std(0xffffff, 0.45, 0.3, {map: t}), x, y + rc + 0.034, -0.857); lab.castShadow = false;
      PRISE[id] = {x, y, top: y + rc + 0.018, t};
      L.cible(c, () => ouvrirMenuPrise(id));
    }));
    function marks() {
      for (const id in PRISE) {
        const tt = []; for (const k in HOSE) if (HOSE[k].tap === id) tt.push(k[0] === 'T' ? k.slice(1) : k === 'S' ? 'R' : k === 'Ep' ? 'E+' : 'E−');
        const gg = PRISE[id].t.userData.g; gg.fillStyle = '#d4d7da'; gg.fillRect(0, 0, 160, 72);
        gg.fillStyle = '#23272b'; gg.font = '600 32px Inter, system-ui, sans-serif'; gg.textAlign = 'left'; gg.fillText('p' + id.split('.')[1], 8, 32);
        if (tt.length) { gg.fillStyle = '#b5651d'; gg.font = '600 28px Inter, system-ui, sans-serif'; gg.fillText(tt.join(' '), 8, 64); }
        PRISE[id].t.needsUpdate = true;
      }
      dessinerFlexibles();
    }

    /* ---------------- Organe de la portion 5 ---------------- */
    const orgG = new T.Group(); orgG.position.set(0, ROWY[4], ZP); G.add(orgG);
    let orgAnime = null;
    function construireOrgane() {
      while (orgG.children.length) { const o = orgG.children[0]; orgG.remove(o); }
      orgAnime = null;
      const o = M.obj; if (!o) return;
      const b = add(new T.CylinderGeometry(0.014, 0.014, 0.08, 6), laiton, 0, 0, 0, orgG); b.rotation.z = Math.PI / 2;
      if (o.type === 'boisseau') {
        add(new T.SphereGeometry(0.021, 20, 14), laiton, 0, 0, 0, orgG);
        add(new T.CylinderGeometry(0.005, 0.005, 0.02, 10), chrome, 0, 0.024, 0, orgG);
        const piv = new T.Group(); piv.position.set(0, 0.035, 0); orgG.add(piv);
        add(new T.BoxGeometry(0.1, 0.007, 0.018), std(0x1f4f9e, 0.45), 0.04, 0, 0, piv);
        orgAnime = () => { piv.rotation.y = -(90 - o.ang) / 90 * Math.PI / 2; };
      } else if (o.type === 'siege') {
        add(new T.BoxGeometry(0.06, 0.04, 0.035), laiton, 0, 0, 0, orgG);
        add(new T.CylinderGeometry(0.013, 0.016, 0.04, 6), laiton, 0, 0.04, 0, orgG);
        const tige = add(new T.CylinderGeometry(0.003, 0.003, 1, 10), chrome, 0, 0, 0, orgG);
        const vol = add(new T.TorusGeometry(0.028, 0.004, 10, 32), rouge, 0, 0, 0, orgG); vol.rotation.x = Math.PI / 2;
        for (let k = 0; k < 3; k++) { const r = add(new T.BoxGeometry(0.056, 0.004, 0.004), rouge, 0, 0, 0, vol); r.rotation.z = k * Math.PI / 3; }
        orgAnime = () => { const h = 0.075 + 0.004 * o.turns; vol.position.y = h; tige.scale.y = h - 0.05; tige.position.y = 0.05 + (h - 0.05) / 2; vol.rotation.z = o.turns * 2 * Math.PI / 8; };
      } else {
        add(new T.BoxGeometry(0.045, 0.03, 0.03), laiton, 0, 0, 0, orgG);
        add(new T.CylinderGeometry(0.008, 0.01, 0.03, 6), laiton, 0, 0.03, 0, orgG);
        const bt = add(new T.CylinderGeometry(0.013, 0.013, 0.018, 20), noir, 0, 0.055, 0, orgG);
        add(new T.BoxGeometry(0.004, 0.019, 0.026), rouge, 0, 0, 0, bt);
        orgAnime = () => { bt.rotation.y = o.turns * 2 * Math.PI / 4; bt.position.y = 0.055 + 0.0015 * o.turns; };
      }
      orgG.traverse(n => { n.castShadow = true; });
      if (orgAnime) orgAnime();
    }

    /* ---------------- Pompe, V10 et débitmètre ---------------- */
    const XF = -1.60;
    add(new T.BoxGeometry(0.26, 0.04, 0.26), std(0x3a4047, 0.6, 0.3), -1.92, 0.02, -0.6);
    add(new T.CylinderGeometry(0.055, 0.06, 0.38, 32), inox, -1.92, 0.23, -0.6);
    for (let k = 0; k < 5; k++) add(new T.TorusGeometry(0.057, 0.003, 8, 32), inox, -1.92, 0.1 + k * 0.065, -0.6).rotation.x = Math.PI / 2;
    add(new T.CylinderGeometry(0.075, 0.075, 0.24, 32), bleuMoteur, -1.92, 0.54, -0.6);
    for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * Math.PI; add(new T.BoxGeometry(0.006, 0.2, 0.012), bleuMoteur, -1.92 + 0.078 * Math.cos(a), 0.54, -0.6 + 0.078 * Math.sin(a)).rotation.y = -a; }
    add(new T.CylinderGeometry(0.06, 0.07, 0.04, 32), std(0x2b2f33, 0.6), -1.92, 0.68, -0.6);
    const vis = add(new T.CylinderGeometry(0.008, 0.008, 0.012, 6), laiton, -1.92, 0.43, -0.54); vis.rotation.x = Math.PI / 2; vis.name = 'vis de purge';
    L.cible(vis, () => purgerPompe());
    const ledP = add(new T.SphereGeometry(0.008, 12, 10), new T.MeshBasicMaterial({color: 0x444444, toneMapped: false}), -1.92, 0.62, -0.52);
    conduite([[-1.92, 0.40, -0.6], [-1.92, 0.40, -0.70], [-1.75, 0.40, -0.70], [-1.75, 0.40, ZP], [XF, 0.40, ZP], [XF, 0.99, ZP]], 0.012, galva, 0.04);
    conduite([[-1.92, 0.08, -0.6], [-1.72, 0.08, -0.6], [-1.62, 0.2, -0.6]], 0.014, pvc, 0.03);
    conduite([[XF, 1.42, ZP], [XF, 1.74, ZP], [XA, 1.74, ZP], [XA, 1.70, ZP]], 0.013, galva, 0.04);
    // V10 : vanne de réglage fin à volant
    add(new T.BoxGeometry(0.05, 0.06, 0.04), laiton, XF, 0.86, ZP);
    add(new T.CylinderGeometry(0.006, 0.006, 0.06, 10), chrome, XF, 0.86, ZP + 0.045).rotation.x = Math.PI / 2;
    const volant = new T.Group(); volant.position.set(XF, 0.86, ZP + 0.075); G.add(volant);
    add(new T.TorusGeometry(0.035, 0.005, 10, 36), noir, 0, 0, 0, volant);
    for (let k = 0; k < 3; k++) add(new T.BoxGeometry(0.07, 0.005, 0.005), noir, 0, 0, 0, volant).rotation.z = k * Math.PI / 3;
    add(new T.BoxGeometry(0.006, 0.012, 0.006), rouge, 0, 0.035, 0.005, volant);
    etiquette('V10', XF + 0.06, 0.86, ZP + 0.02);
    // débitmètre à flotteur Fl1
    const RY0 = 1.0, RY1 = 1.42, yRota = v => RY0 + (RY1 - RY0) * clip(v, 0, 4.2) / 4.2;
    add(lathe([[0.011, RY0], [0.016, RY1]], 32), verre, XF, 0, ZP);
    for (const y of [RY0 - 0.01, RY1 + 0.01]) add(new T.CylinderGeometry(0.02, 0.02, 0.03, 6), laiton, XF, y, ZP);
    const flotteur = new T.Group(); G.add(flotteur);
    add(new T.CylinderGeometry(0.0095, 0.003, 0.016, 20), std(0xc0392b, 0.35), 0, -0.008, 0, flotteur);
    add(new T.CylinderGeometry(0.0095, 0.0095, 0.003, 20), std(0xc0392b, 0.35), 0, 0, 0, flotteur);
    const echRota = tex(160, 2048, (gg, w, h) => {
      gg.fillStyle = '#fbfaf6'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#1d2530';
      const Y = v => h - (yRota(v) - (RY0 - 0.01)) / (RY1 - RY0 + 0.02) * h;
      for (let v = 0.4; v <= 4.0001; v = Math.round((v + 0.1) * 10) / 10) { const big = Math.abs(v * 2 - Math.round(v * 2)) < 1e-6; gg.fillRect(0, Y(v) - 2, big ? 60 : 34, 4); if (big) { gg.font = '600 34px Inter, system-ui, sans-serif'; gg.fillText(fr(v, 1), 66, Y(v) + 12); } }
      gg.font = '600 30px Inter, system-ui, sans-serif'; gg.fillText('m³/h', 50, 40);
    });
    add(new T.PlaneGeometry(0.032, RY1 - RY0 + 0.02), std(0xffffff, 0.5, 0, {map: echRota}), XF + 0.034, (RY0 + RY1) / 2, ZP);
    etiquette('Fl1', XF - 0.035, RY1 + 0.04, ZP + 0.02);

    /* ---------------- Retour, V7, V8, B1 et V9 ---------------- */
    barreX(XB, 1.64, 1.74, 0.013, galva);
    const v7piv = robinetBoisseau(1.38, 1.74, ZP); etiquette('V7', 1.38, 1.80, ZP + 0.02);
    add(new T.SphereGeometry(0.022, 20, 14), laiton, 1.50, 1.74, ZP);
    const v8piv = new T.Group(); v8piv.position.set(1.50, 1.74, ZP + 0.03); G.add(v8piv);
    add(new T.BoxGeometry(0.07, 0.009, 0.008), std(0x1f4f9e, 0.45), 0.03, 0, 0, v8piv);
    etiquette('V8', 1.56, 1.80, ZP + 0.02);
    barreY(1.50, 1.27, 1.74, 0.011, galva); barreY(1.64, 0.46, 1.74, 0.012, galva);
    for (const [nom, x, f] of [['V7', 1.38, () => { M.v7 = M.v7 > 0 ? 0 : 90; }], ['V8', 1.50, () => { M.v8 = M.v8 === 'B2' ? 'B1' : 'B2'; }]]) {
      const h = add(new T.SphereGeometry(0.05, 10, 8), new T.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}), x, 1.75, ZP + 0.01); h.castShadow = false; h.name = nom;
      L.cible(h, () => { f(); dirty = true; majVannes(); log('banc', nom + ' : ' + (nom === 'V7' ? (M.v7 ? 'ouvert' : 'fermé') : 'vers ' + M.v8)); });
    }
    // réservoir de mesure B1 (1 cm = 0,3436 dm³, échelle 0 à 75 cm)
    const B1Y = 0.47, B1H = 0.75;
    const acryl = new T.MeshPhysicalMaterial({color: 0xf2f6f8, roughness: 0.08, transparent: true, opacity: 0.25, clearcoat: 1, depthWrite: false, side: T.DoubleSide});
    const b1 = add(new T.BoxGeometry(0.2, B1H + 0.02, 0.16), acryl, 1.5, B1Y + B1H / 2, -0.75); b1.renderOrder = 3;
    const gEau = new T.BoxGeometry(0.19, 1, 0.15); gEau.translate(0, 0.5, 0);
    const eauB1 = add(gEau, new T.MeshPhysicalMaterial({color: 0x9cc9ea, roughness: 0.05, transparent: true, opacity: 0.55, depthWrite: false}), 1.5, B1Y + 0.003, -0.75); eauB1.renderOrder = 1;
    const echB1 = tex(160, 4096, (gg, w, h) => {
      gg.fillStyle = '#1d2530';
      const Y = cm => h - (cm / 75) * h * (B1H / (B1H + 0.02)) - 0.01 / (B1H + 0.02) * h;
      for (let mm = 0; mm <= 750; mm++) { const L2 = mm % 10 === 0 ? 46 : mm % 5 === 0 ? 30 : 16; gg.fillRect(0, Y(mm / 10) - 1, L2, 2); if (mm % 50 === 0) { gg.font = '600 36px Inter, system-ui, sans-serif'; gg.fillText(String(mm / 10), 54, Y(mm / 10) + 13); } }
      gg.font = '600 30px Inter, system-ui, sans-serif'; gg.fillText('cm', 80, 34);
    });
    add(new T.PlaneGeometry(0.04, B1H + 0.02), std(0xffffff, 0.5, 0, {map: echB1, alphaTest: 0.3}), 1.43, B1Y + B1H / 2, -0.669);
    etiquette('B1', 1.5, B1Y + B1H + 0.06, -0.67);
    const filet = add(new T.CylinderGeometry(0.004, 0.004, 1, 10), new T.MeshPhysicalMaterial({color: 0x9cc9ea, roughness: 0.05, transparent: true, opacity: 0.7}), 1.5, 1, -0.79);
    const v9piv = new T.Group(); v9piv.position.set(1.5, B1Y + 0.02, -0.66); G.add(v9piv);
    add(new T.BoxGeometry(0.05, 0.007, 0.01), rouge, 0.02, 0, 0, v9piv);
    add(new T.SphereGeometry(0.012, 12, 10), laiton, 1.5, B1Y + 0.02, -0.67);
    etiquette('V9', 1.56, B1Y + 0.05, -0.66);
    { const h = add(new T.SphereGeometry(0.04, 10, 8), new T.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}), 1.5, B1Y + 0.02, -0.66); h.castShadow = false; h.name = 'V9';
      L.cible(h, () => { ST.v9 = !ST.v9; majVannes(); }); }

    /* ---------------- Tableau de manomètres (8 tubes, 1000 mm CE) ---------------- */
    const mb = new T.Group(); L.placer(mb, 2.02, 0, -0.72, -0.35); G.add(mb);
    const MY0 = 0.70, tubeX = i => -0.105 + i * 0.03;
    add(new T.BoxGeometry(0.40, 1.24, 0.02), std(0xf4f2ec, 0.6), 0, 1.21, -0.012, mb);
    const fond = tex(512, 2048, (gg, w, h) => { gg.fillStyle = '#f7f5ef'; gg.fillRect(0, 0, w, h); for (let mm = 0; mm <= 1000; mm += 10) { gg.fillStyle = mm % 100 ? 'rgba(60,70,80,.18)' : 'rgba(60,70,80,.45)'; gg.fillRect(0, h - (mm + 20) / 1040 * h, w, mm % 100 ? 2 : 4); } });
    add(new T.PlaneGeometry(0.27, 1.04), std(0xffffff, 0.6, 0, {map: fond}), 0.0, MY0 + 0.5, 0.0, mb);
    const echM = tex(192, 8192, (gg, w, h) => {
      gg.fillStyle = '#f7f5ef'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#1d2530';
      const Y = mm => h - (mm + 20) / 1040 * h;
      for (let mm = 0; mm <= 1000; mm++) { const L2 = mm % 10 === 0 ? 60 : mm % 5 === 0 ? 42 : 24; gg.fillRect(w - L2, Y(mm) - 1.5, L2, 3); if (mm % 50 === 0) { gg.font = '600 40px Inter, system-ui, sans-serif'; gg.textAlign = 'left'; gg.fillText(String(mm), 4, Y(mm) + 14); } }
    });
    add(new T.PlaneGeometry(0.05, 1.04), std(0xffffff, 0.5, 0, {map: echM}), -0.16, MY0 + 0.5, 0.002, mb);
    const colEau = [];
    const eauMat = std(0x2a72b8, 0.2, 0, {envMapIntensity: 1.2});
    for (let i = 0; i < 8; i++) {
      const x = tubeX(i);
      add(new T.CylinderGeometry(0.0045, 0.0045, 1.12, 16), verre, x, MY0 + 0.5, 0.012, mb);
      const gC = new T.CylinderGeometry(0.0036, 0.0036, 1, 12); gC.translate(0, 0.5, 0);
      const c = add(gC, eauMat, x, MY0, 0.012, mb); colEau.push(c);
      add(new T.CylinderGeometry(0.004, 0.004, 0.03, 10), laiton, x, MY0 - 0.07, 0.012, mb);
      etiquette(String(i + 1), x, MY0 - 0.1, 0.014, 0.035, mb);
    }
    const hb = add(new T.CylinderGeometry(0.006, 0.006, 0.3, 16), inox, 0, MY0 + 1.07, 0.012, mb); hb.rotation.z = Math.PI / 2;
    const knob = (x, nom, f) => {
      const k = add(new T.CylinderGeometry(0.014, 0.014, 0.02, 20), rouge, x, MY0 + 1.1, 0.02, mb); k.rotation.x = Math.PI / 2; k.name = nom;
      etiquette(nom, x, MY0 + 1.14, 0.02, 0.04, mb); L.cible(k, f); return k;
    };
    const kVent = knob(-0.13, 'Ventilation', () => { TUB.vent = !TUB.vent; majVannes(); log('banc', 'ventilation ' + (TUB.vent ? 'ouverte' : 'fermée')); });
    const kRin = knob(0.13, 'Rinçage', () => { TUB.rinse = !TUB.rinse; majVannes(); log('banc', 'rinçage ' + (TUB.rinse ? 'ouvert' : 'fermé')); });
    add(new T.BoxGeometry(0.04, 0.62, 0.04), alu, 0, 0.31, -0.03, mb);
    add(new T.BoxGeometry(0.4, 0.03, 0.3), alu, 0, 0.015, 0.05, mb);

    /* ---------------- Table d'instruments : tube-ressort et indicateur électronique ---------------- */
    const tb = new T.Group(); L.placer(tb, 2.62, 0, -0.42, -0.65); G.add(tb);
    add(new T.BoxGeometry(0.55, 0.03, 0.42), L.bois([170, 120, 75], [1, 1]), 0, 0.85, 0, tb);
    for (const [x, z] of [[-0.25, -0.18], [0.25, -0.18], [-0.25, 0.18], [0.25, 0.18]]) add(new T.BoxGeometry(0.03, 0.85, 0.03), alu, x, 0.425, z, tb);
    // manomètre à tube-ressort (−1 à 1,5 bar)
    add(new T.CylinderGeometry(0.008, 0.008, 0.36, 12), chrome, -0.14, 1.04, -0.12, tb);
    const cad = new T.Group(); cad.position.set(-0.14, 1.27, -0.11); tb.add(cad);
    add(new T.CylinderGeometry(0.115, 0.115, 0.035, 48), noir, 0, 0, -0.018, cad).rotation.x = Math.PI / 2;
    const vmin = -1, vmax = 1.5, a0 = -225 * Math.PI / 180, a1 = 45 * Math.PI / 180, A = x => a0 + (x - vmin) / (vmax - vmin) * (a1 - a0);
    const tCad = tex(440, 440, (gg) => {
      gg.translate(10, 0); gg.scale(2, 2); const cx = 105, cy = 110, R = 88;
      gg.fillStyle = '#fbfbf7'; gg.beginPath(); gg.arc(cx, cy, 100, 0, 7); gg.fill();
      for (let x = vmin; x <= vmax + 1e-9; x = Math.round((x + 0.05) * 100) / 100) { const a = A(x), big = Math.abs(x * 4 - Math.round(x * 4)) < 1e-6, lab = Math.abs(x * 2 - Math.round(x * 2)) < 1e-6, Lg = lab ? 14 : big ? 10 : 6;
        gg.strokeStyle = '#222'; gg.lineWidth = lab ? 2 : big ? 1.4 : 0.8; gg.beginPath(); gg.moveTo(cx + R * Math.cos(a), cy + R * Math.sin(a)); gg.lineTo(cx + (R - Lg) * Math.cos(a), cy + (R - Lg) * Math.sin(a)); gg.stroke();
        if (lab) { gg.fillStyle = '#222'; gg.font = '12px Inter, system-ui, sans-serif'; gg.textAlign = 'center'; gg.fillText(String(x).replace('.', ','), cx + (R - 28) * Math.cos(a), cy + (R - 28) * Math.sin(a) + 4); } }
      gg.fillStyle = '#222'; gg.font = '12px Inter, system-ui, sans-serif'; gg.textAlign = 'center'; gg.fillText('bar', cx, cy - 30);
    });
    add(new T.CircleGeometry(0.11, 48), std(0xffffff, 0.5, 0, {map: tCad}), 0, 0, 0.001, cad);
    const aig = new T.Group(); aig.position.z = 0.004; cad.add(aig);
    const gA = new T.BoxGeometry(0.095, 0.003, 0.002); gA.translate(0.035, 0, 0);
    add(gA, std(0xb03a2e, 0.4), 0, 0, 0, aig); add(new T.CylinderGeometry(0.006, 0.006, 0.004, 16), noir, 0, 0, 0.002, aig).rotation.x = Math.PI / 2;
    add(new T.CircleGeometry(0.11, 48), verre, 0, 0, 0.008, cad);
    const kSpr = add(new T.CylinderGeometry(0.01, 0.01, 0.016, 16), laiton, 0, -0.14, 0.01, cad); kSpr.rotation.x = Math.PI / 2; kSpr.name = 'purge tube-ressort';
    etiquette('Purge', 0.05, -0.14, 0.01, 0.06, cad);
    L.cible(kSpr, () => { ST.sprV = !ST.sprV; majVannes(); log('banc', 'purge du tube-ressort ' + (ST.sprV ? 'ouverte' : 'fermée')); });
    // indicateur électronique de pression différentielle
    const ei = new T.Group(); ei.position.set(0.1, 0.9, 0.02); ei.rotation.x = -0.5; tb.add(ei);
    add(new T.BoxGeometry(0.22, 0.13, 0.05), std(0x2e3338, 0.5), 0, 0.06, 0, ei);
    const lcd = L.panneau(0.16, 0.05, 512, 160, ei); L.placer(lcd, 0, 0.09, 0.026);
    const eiBtn = L.grille({cols: 3, rows: 1, w: 0.2, h: 0.04, parent: ei, pw: 220, ph: 80, cells: [
      {t: () => ST.eOn ? 'Arrêt' : 'Marche', on: () => ST.eOn, down: () => { ST.eOn = !ST.eOn; if (ST.eOn) ST.eZero = ST.eZero || (Math.random() < 0.5 ? -1 : 1) * (1 + 3 * Math.random()); }},
      {t: 'Zero Key', down: () => { if (ST.eOn && !ST.eDead) ST.eZero = -eRaw0(); }},
      {t: 'Purger', down: () => purgerElec()}]});
    L.placer(eiBtn, 0, 0.035, 0.026); eiBtn.name = 'indicateur';

    /* ---------------- Flexibles ---------------- */
    G.updateMatrixWorld(true);
    const vers = (grp, x, y, z) => G.worldToLocal(grp.localToWorld(new T.Vector3(x, y, z)));
    const DEST = {};
    for (let i = 1; i <= 8; i++) DEST['T' + i] = vers(mb, tubeX(i - 1), MY0 - 0.085, 0.012);
    DEST.S = vers(cad, 0, -0.12, -0.03);
    DEST.Ep = vers(ei, -0.06, 0.06, -0.03); DEST.Em = vers(ei, 0.06, 0.06, -0.03);
    const flexMat = new T.MeshPhysicalMaterial({color: 0xa9d3e6, roughness: 0.25, transparent: true, opacity: 0.85, clearcoat: 0.6});
    const FLEX = {};
    function dessinerFlexibles() {
      for (const k in HOSE) {
        if (FLEX[k]) { G.remove(FLEX[k]); FLEX[k].geometry.dispose(); FLEX[k] = null; }
        const id = HOSE[k].tap; if (!id) continue;
        const p = PRISE[id], s = new T.Vector3(p.x, p.top, ZP), d = DEST[k];
        const pts = [s, s.clone().add(new T.Vector3(0, 0.04, 0.05)), new T.Vector3((s.x + d.x) / 2, 0.55, -0.42), d.clone().add(new T.Vector3(0, -0.12, 0.08)), d];
        const o = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 60, 0.003, 8), flexMat);
        o.castShadow = true; G.add(o); FLEX[k] = o;
      }
    }

    /* ---------------- Menu d'une prise ---------------- */
    let menuPrise = null;
    function fermerMenuPrise() { if (menuPrise) { L.retirer(menuPrise); menuPrise = null; } }
    function ouvrirMenuPrise(id) {
      fermerMenuPrise();
      const keys = Object.keys(HOSE), p = PRISE[id];
      const cells = keys.map(k => ({t: (HOSE[k].tap === id ? '✔ ' : '') + 'Flexible du ' + HNAME(k) + (HOSE[k].tap && HOSE[k].tap !== id ? ' (en ' + HOSE[k].tap + ')' : ''), on: () => HOSE[k].tap === id, down: () => { connect(k, id); fermerMenuPrise(); }}));
      cells.push({t: 'Débrancher les flexibles de cette prise', danger: true, down: () => { for (const k in HOSE) if (HOSE[k].tap === id) connect(k, null); fermerMenuPrise(); }});
      cells.push({t: 'Fermer', c: '#6b625a', down: () => fermerMenuPrise()});
      menuPrise = L.grille({cols: 1, rows: cells.length, w: 0.34, h: 0.026 * cells.length + 0.024, pw: 760, ph: 64, socle: true, titre: 'Prise ' + id.replace('.', ' · p'), cells});
      menuPrise.name = 'menu prise';
      L.placer(menuPrise, clip(p.x, -1.0, 1.1), clip(p.y + 0.05, 1.12, 1.45), -0.58);
    }
    function connect(k, id) {
      const h = HOSE[k];
      if (id && M.pump && M.P(id) > 0.6) msg('mhm', 'Prise ' + id + ' sous pression : de l’eau gicle au raccordement. Déplacez les flexibles portion de mesure hors pression.', 'warn');
      h.tap = id; if (id) { h.bub = true; h.e = (Math.random() < 0.5 ? -1 : 1) * (0.02 + 0.06 * Math.random()); h.f = 0.1 + 0.25 * Math.random(); }
      log('banc', 'flexible du ' + HNAME(k) + (id ? ' raccordé en ' + id : ' débranché'));
      marks();
    }
    const seen = k => { const h = HOSE[k]; if (!h.tap) return null; const p = M.P(h.tap); return h.bub ? p + h.e + h.f * (p - M.Pst) * 0.3 : p; };

    /* ---------------- Physique du tableau de manomètres (reprise du banc HTML) ---------------- */
    const TUB = {h: Array(8).fill(0.95), vent: false, rinse: false, C: AATM * 8 * (TT - 0.95), msg: ''};
    const ic_bub = () => [...Array(8).keys()].some(i => HOSE['T' + (i + 1)].tap && HOSE['T' + (i + 1)].bub);
    function tubStep(dt) {
      const P = [...Array(8)].map((_, i) => seen('T' + (i + 1))), con = P.map(p => p != null), w = [];
      const kk = 1 - Math.exp(-dt / 0.4);
      if (TUB.rinse) {
        const press = P.filter(p => p != null && p > TOP + 0.05);
        for (let i = 0; i < 8; i++) if (con[i]) { if (P[i] > TOP + 0.05) { TUB.h[i] += (TOP - TUB.h[i]) * kk; HOSE['T' + (i + 1)].rt = (HOSE['T' + (i + 1)].rt || 0) + dt; if (HOSE['T' + (i + 1)].rt > 3) HOSE['T' + (i + 1)].bub = false; } else { HOSE['T' + (i + 1)].rt = 0; TUB.h[i] += (clip(P[i], 0, TOP) - TUB.h[i]) * kk; } }
        if (press.length) TUB.C = Math.max(0, TUB.C - 6 * dt); else TUB.C = AATM * TUB.h.reduce((s, h) => s + TT - h, 0);
        if (!press.length && con.some(x => x)) w.push('Pression insuffisante pour rincer : pompe en marche, V10 ouverte, éventuellement V7 un peu fermé.');
      } else if (TUB.vent) {
        for (let i = 0; i < 8; i++) if (con[i]) { let t = P[i]; if (t > TT) { w.push('L’eau sort par la soupape de ventilation ouverte !'); t = TT; } t = Math.max(0, t); const rate = 0.06 * dt; TUB.h[i] += clip(t - TUB.h[i], -rate, rate); }
        TUB.C = AATM * TUB.h.reduce((s, h) => s + TT - h, 0);
      } else {
        const ic = [...Array(8).keys()].filter(i => con[i]), Su = [...Array(8).keys()].filter(i => !con[i]).reduce((s, i) => s + TT - TUB.h[i], 0);
        if (ic.length) {
          const n = ic.length, b = Su + ic.reduce((s, i) => s + TT - AATM - P[i], 0), C = Math.max(TUB.C, 1e-6), hL = (-b + Math.sqrt(b * b + 4 * n * C)) / (2 * n);
          let tg = ic.map(i => AATM + P[i] - hL); const mx = Math.max(...tg);
          if (mx > TOP) { w.push('L’eau déborde par la conduite de liaison supérieure vers le tube où la pression est la plus faible : réduisez le débit et refaites le zéro si besoin.'); TUB.C *= Math.exp(-0.03 * dt); tg = tg.map(t => Math.min(t, TOP)); }
          if (Math.min(...tg) < 0) { w.push('Une colonne descend sous l’échelle : de l’air entre dans le flexible.'); ic.forEach((i, j) => { if (tg[j] < 0) HOSE['T' + (i + 1)].bub = true; }); tg = tg.map(t => Math.max(0, t)); }
          ic.forEach((i, j) => TUB.h[i] += (tg[j] - TUB.h[i]) * kk);
        }
      }
      if (ic_bub()) w.push('Bulles d’air dans des flexibles du tableau : rincez-les (soupape de rinçage) avant de mesurer.');
      const t = [...new Set(w)].join(' '); if (t !== TUB.msg) { msg('mtub', t, 'warn'); TUB.msg = t; }
    }

    /* ---------------- Indicateur électronique et purges ---------------- */
    const eRaw0 = () => { const a = seen('Ep'), b = seen('Em'); return (a == null || b == null) ? 0 : (a - b) * M.rho * g / 100; };
    function purgerElec() {
      const ok = M.pump && (M.res && M.res.Q > 0.2) && [HOSE.Ep, HOSE.Em].every(h => h.tap && M.P(h.tap) > 0.3);
      if (ok) { HOSE.Ep.bub = false; HOSE.Em.bub = false; msg('mel', 'Flexibles rincés dans B2 jusqu’à ce qu’il n’y ait plus de bulles, puis raccordés à l’indicateur.', 'ok'); }
      else msg('mel', 'Pour purger : raccordez les deux flexibles à la portion de mesure, ouvrez-la, pompe en marche et débit suffisant (V10), puis laissez couler dans B2.', 'warn');
    }
    function purgerPompe() {
      if (M.pump && M.res && M.res.Q > 0.05) { M.pumpAir = false; dirty = true; msg('mhm', 'Vis de purge desserrée : l’air s’échappe, puis de l’eau ; vis resserrée.', 'ok'); }
      else msg('mhm', 'Ouvrez une portion de mesure et la vanne V10 pour que la pompe puisse refouler, mettez-la en marche, puis purgez.', 'warn');
    }

    /* ---------------- Pupitre ---------------- */
    const tours = x => fr(x, 2).replace(/,00$/, '').replace(/0$/, '') + ' tour' + (x > 1 ? 's' : '');
    const v10 = d => { M.x10 = clip(Math.round((M.x10 + d) * 100) / 100, 0, 8); dirty = true; };
    const v7 = d => { M.v7 = clip(M.v7 + d, 0, 90); dirty = true; majVannes(); };
    const orgPas = s => { const o = M.obj; if (!o) { msg('mvi', 'Aucun organe monté dans la portion 5.', 'ko'); return; }
      if (o.type === 'boisseau') o.ang = clip(o.ang + 15 * s, 0, 90); else { const mx = o.type === 'siege' ? 4 : 10; o.turns = clip(Math.round((o.turns + 0.25 * s) * 4) / 4, 0, mx); }
      dirty = true; if (orgAnime) orgAnime(); };
    const pupitre = L.grille({cols: 4, rows: 5, w: 0.62, h: 0.32, pw: 270, ph: 96, socle: true, titre: () => 'Eau ' + fr(M.T, 1) + ' °C · V10 : ' + tours(M.x10) + ' · V7 : ' + (M.v7 >= 90 ? 'ouvert' : M.v7 <= 0 ? 'fermé' : M.v7 + '°') + ' · chrono ' + fr(ST.chr, 2) + ' s', cells: [
      {t: () => 'Pompe P1\n' + (M.pump ? 'en marche' : 'arrêtée'), on: () => M.pump, down: () => { M.pump = !M.pump; dirty = true; log('banc', 'pompe ' + (M.pump ? 'en marche' : 'arrêtée')); }},
      {t: 'Purger\nla pompe', down: () => purgerPompe()},
      {t: 'V10\n− 1 tour', down: () => v10(-1)}, {t: 'V10\n+ 1 tour', down: () => v10(1)},
      {t: 'V10\n− ¼ tour', down: () => v10(-0.25)}, {t: 'V10\n+ ¼ tour', down: () => v10(0.25)},
      {t: 'V10\n− réglage fin', down: () => v10(-0.05)}, {t: 'V10\n+ réglage fin', down: () => v10(0.05)},
      {t: 'V7\n− 15°', down: () => v7(-15)}, {t: 'V7\n+ 15°', down: () => v7(15)},
      {t: () => 'V8\nvers ' + (M.v8 === 'B2' ? 'B2 (réservoir)' : 'B1 (mesure)'), on: () => M.v8 === 'B1', down: () => { M.v8 = M.v8 === 'B2' ? 'B1' : 'B2'; majVannes(); }},
      {t: () => 'V9 vidange B1\n' + (ST.v9 ? 'ouverte' : 'fermée'), on: () => !ST.v9, down: () => { ST.v9 = !ST.v9; majVannes(); }},
      {t: () => 'Organe\n' + OCOURT[M.obj ? M.obj.type : selType], down: () => { if (M.obj) { msg('mvi', 'Démontez d’abord l’organe en place.', 'ko'); return; } const l = Object.keys(OCOURT); selType = l[(l.indexOf(selType) + 1) % l.length]; }},
      {t: () => M.obj ? 'Démonter\nl’organe' : 'Monter\nl’organe', down: () => monterDemonter()},
      {t: () => M.obj && M.obj.type === 'boisseau' ? 'Levier\n− 15°' : 'Volant\n− ¼ tour', down: () => orgPas(-1)},
      {t: () => M.obj && M.obj.type === 'boisseau' ? 'Levier\n+ 15°' : 'Volant\n+ ¼ tour', down: () => orgPas(1)},
      {t: () => 'Chronomètre\n' + (ST.chrRun ? 'arrêter' : 'démarrer'), on: () => ST.chrRun, down: () => { ST.chrRun = !ST.chrRun; }},
      {t: 'Chronomètre\nremise à zéro', down: () => { if (!ST.chrRun) ST.chr = 0; }},
      {t: 'Réinitialiser\nle banc', danger: true, down: () => reset()},
      null]});
    pupitre.name = 'pupitre';
    L.placer(pupitre, 0.15, 1.0, -0.36, 0, -0.6);
    add(new T.CylinderGeometry(0.025, 0.025, 0.88, 24), alu, 0.15, 0.44, -0.40);
    add(new T.CylinderGeometry(0.16, 0.18, 0.02, 40), std(0x2a2e33, 0.5, 0.4), 0.15, 0.01, -0.40);
    L.ombre(0.15, 0, -0.40, 0.5, 0.5, G, 0.5);
    L.placerMenu(0.58, 0.95, -0.33, -0.15, -0.6);
    function monterDemonter() {
      if (!M.obj) { M.obj = {type: selType, ang: 0, turns: 0}; msg('mvi', 'Organe monté avec l’écrou-raccord et le manchon coulissant (joints toriques en place). Il est livré fermé.', 'ok'); }
      else { if (M.pump && M.v[4]) { msg('mvi', 'La portion 5 est sous pression : fermez V5 (ou arrêtez la pompe) avant de démonter.', 'ko'); return; } selType = M.obj.type; M.obj = null; msg('mvi', 'Organe démonté (eau recueillie dans un seau).', 'info'); }
      construireOrgane(); dirty = true;
    }

    /* ---------------- Panneau de messages ---------------- */
    const pm = L.panneau(0.4, 0.24, 1000, 600); L.placer(pm, -0.78, 1.0, -0.36, 0.75, -0.3);
    L.placerJournal(2.55, 1.55, -0.85, -0.6);
    function drawMsgs() {
      const gg = pm.userData.g; gg.fillStyle = '#14181c'; gg.fillRect(0, 0, 1000, 600);
      gg.fillStyle = '#9aa5ae'; gg.font = '500 26px Inter, system-ui, sans-serif'; gg.fillText('ÉTAT DU BANC HM 122', 28, 52);
      gg.font = '400 25px Inter, system-ui, sans-serif'; gg.fillStyle = '#c9d1d7';
      gg.fillText('Organe en portion 5 : ' + (M.obj ? ONAME[M.obj.type] + (M.obj.type === 'boisseau' ? ' (' + M.obj.ang + '°)' : ' (' + tours(M.obj.turns) + ')') : 'aucun'), 28, 100);
      gg.fillText('Ventilation : ' + (TUB.vent ? 'ouverte' : 'fermée') + ' · rinçage : ' + (TUB.rinse ? 'ouvert' : 'fermé') + ' · purge tube-ressort : ' + (ST.sprV ? 'ouverte' : 'fermée'), 28, 138);
      let y = 190;
      const lignes = Object.values(MS).filter(Boolean);
      if (!lignes.length) { gg.fillStyle = '#7fbf8f'; gg.font = '400 27px Inter, system-ui, sans-serif'; gg.fillText('Aucune alerte.', 28, y); }
      for (const l of lignes) {
        const [t, cls] = l.split('|'); gg.fillStyle = cls === 'ok' ? 'rgba(127,191,143,.16)' : cls === 'ko' ? 'rgba(255,143,122,.18)' : cls === 'info' ? 'rgba(95,179,230,.16)' : 'rgba(240,164,58,.16)';
        const mots = t.split(' '), rows = []; let cur = '';
        gg.font = '27px Inter, system-ui, sans-serif';
        for (const m of mots) { const e = cur ? cur + ' ' + m : m; if (gg.measureText(e).width > 900) { rows.push(cur); cur = m; } else cur = e; }
        rows.push(cur);
        gg.fillRect(20, y - 30, 960, rows.length * 34 + 16);
        gg.fillStyle = '#e7ebee'; rows.forEach((r, i) => gg.fillText(r, 34, y + i * 34));
        y += rows.length * 34 + 28; if (y > 580) break;
      }
      pm.userData.t.needsUpdate = true; msgsSales = false;
    }

    /* ---------------- Mise à jour des visuels ---------------- */
    function majVannes() {
      leviers.forEach((p, i) => { p.rotation.y = M.v[i] ? 0 : -Math.PI / 2; });
      v7piv.rotation.y = -(90 - M.v7) / 90 * Math.PI / 2;
      v8piv.rotation.z = M.v8 === 'B1' ? -Math.PI / 2 : 0;
      v9piv.rotation.y = ST.v9 ? 0 : -Math.PI / 2;
      kVent.material = TUB.vent ? std(0x2f8f4f, 0.45) : rouge; kRin.material = TUB.rinse ? std(0x2f8f4f, 0.45) : rouge;
      kSpr.material = ST.sprV ? std(0x2f8f4f, 0.45) : laiton;
      msgsSales = true;
    }
    function reset() {
      M.setT(Math.round((21 + 5 * Math.random()) * 10) / 10); M.rotK = 0.99 + 0.02 * Math.random();
      M.pump = false; M.pumpAir = true; M.x10 = 0; M.v7 = 90; M.v8 = 'B2'; M.v = [false, false, false, false, false, false]; M.obj = {type: 'boisseau', ang: 90, turns: 0}; M.res = null;
      Object.assign(ST, {B1: 0, v9: true, chr: 0, chrRun: false, sprV: false, eOn: false, eZero: 0, eDead: false});
      for (const k in HOSE) { HOSE[k].tap = null; HOSE[k].bub = true; }
      TUB.h = Array(8).fill(0.95); TUB.vent = false; TUB.rinse = false; TUB.C = AATM * 8 * (TT - 0.95);
      for (const k in MS) MS[k] = '';
      fermerMenuPrise(); construireOrgane(); majVannes(); marks(); dirty = true; msgsSales = true;
      log('banc', 'banc réinitialisé, eau à ' + fr(M.T, 1) + ' °C');
    }

    /* ---------------- Boucle ---------------- */
    let tW = 0, tP = 0;
    this.maj = (dt) => {
      simT += dt;
      if (dirty) { M.solve(); dirty = false; }
      const r = M.res, Qr = r ? r.Qret || 0 : 0;
      if (M.v8 === 'B1') ST.B1 += Qr / 3.6 * dt / 0.3436; if (ST.v9) ST.B1 = Math.max(0, ST.B1 - 2.2 * dt); if (ST.B1 > 75) ST.B1 = 75;
      if (ST.chrRun) ST.chr += dt;
      const n = Math.max(1, Math.ceil(dt / 0.03)); for (let i = 0; i < n; i++) tubStep(dt / n);
      // colonnes d'eau
      const turb = Math.min(1, (r ? r.Q : 0) / 3) * 0.0015;
      colEau.forEach((c, i) => { const h = TUB.h[i] + (HOSE['T' + (i + 1)].tap ? turb * Math.sin(simT * (2.3 + i * 0.37) + i) : 0); c.scale.y = Math.max(0.0005, h); });
      // tube-ressort
      if (HOSE.S.tap && ST.sprV) { if (M.P(HOSE.S.tap) > 0.3) { HOSE.S.rt = (HOSE.S.rt || 0) + dt; if (HOSE.S.rt > 2) HOSE.S.bub = false; } }
      const ps = !HOSE.S.tap ? 0 : ST.sprV ? 0 : (seen('S') * M.rho * g / 1e5) + (HOSE.S.bub ? 0.04 : 0);
      sprN += (ps + 0.003 * Math.sin(simT * 9) * (r && r.Q > 0.2 ? 1 : 0) - sprN) * Math.min(1, dt * 5);
      aig.rotation.z = -A(clip(sprN, vmin - 0.04, vmax + 0.04));
      // débitmètre, B1, volant, pompe
      const q = M.rotaRead() + (r && r.Q > 0.3 ? 0.01 * Math.sin(simT * 5.1) + 0.006 * Math.sin(simT * 13) : 0);
      const qq = q < 0.38 ? 0.25 * Math.min(1, q / 0.38) : q;
      flotteur.position.set(XF, yRota(qq), ZP);
      eauB1.scale.y = Math.max(0.0005, ST.B1 / 100);
      const coule = M.v8 === 'B1' && Qr > 0.01, surf = B1Y + ST.B1 / 100;
      filet.visible = coule; if (coule) { filet.scale.y = 1.27 - surf; filet.position.y = (1.27 + surf) / 2; filet.scale.x = filet.scale.z = 0.6 + Qr / 3; }
      volant.rotation.z = -M.x10 * 2 * Math.PI / 8 * 4;
      ledP.material.color.set(M.pump ? 0x34d058 : 0x444444);
      // alertes (toutes les 0,5 s)
      tW += dt; if (tW > 0.5) { tW = 0; const w = [];
        if (M.pump && M.pumpAir) w.push('Air dans la pompe : débit et pression faibles. Purgez la pompe (vis de purge sur la pompe ou pupitre).');
        if (M.pump && M.v[4] && !M.obj) w.push('Portion 5 ouverte sans organe monté : l’eau s’écoule au sol !');
        if (M.pump && r && r.Q < 0.01 && M.x10 > 0) w.push('La pompe refoule sur des vannes fermées (débit nul).');
        if (ST.B1 >= 75) w.push('B1 est plein : l’eau part par le trop-plein vers B2.');
        if (!(MS.mhm || '').includes('gicle') || !w.length) msg('mhm', w.join(' '), 'warn');
      }
      // indicateur électronique et affichages (10 fois par seconde)
      tP += dt; if (tP > 0.1) { tP = 0;
        const gg = lcd.userData.g; gg.fillStyle = '#a9bb9d'; gg.fillRect(0, 0, 512, 160); gg.fillStyle = '#1d2a12'; gg.textAlign = 'right';
        if (ST.eOn) {
          const pa = HOSE.Ep.tap ? M.P(HOSE.Ep.tap) : 0, pb = HOSE.Em.tap ? M.P(HOSE.Em.tap) : 0; if (Math.max(pa, pb) * M.rho * g / 1e5 > 1.034) ST.eDead = true;
          const v = eRaw0() + ST.eZero + 0.15 * gauss();
          gg.font = 'bold 96px ui-monospace,monospace'; gg.fillText(ST.eDead ? 'ERR' : Math.abs(v) > 344 ? (v > 0 ? 'OL' : '−OL') : (v < 0 ? '−' : '') + fr(Math.abs(v), 1), 400, 115);
          gg.font = '600 34px Inter, system-ui, sans-serif'; gg.fillText('mbar', 500, 115);
          if (ST.eDead) msg('mel', 'Pression supérieure à 1,034 bar appliquée à l’indicateur : capteur détruit. (Réinitialisez le banc.)', 'ko');
        }
        gg.textAlign = 'left'; lcd.userData.t.needsUpdate = true;
        pupitre.userData.maj();
      }
      if (msgsSales) drawMsgs();
    };
    window.SIM = {M, ST, TUB, HOSE, connect, touch: () => { dirty = true; }};
    reset();
  }
});
