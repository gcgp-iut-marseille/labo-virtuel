/* Labo 1 : dosage d'un monoacide par la soude, suivi pH-métrique et phénolphtaléine */
LAB.enregistrer('dosage', {
  titre: 'Dosage acide-base',
  aide: 'Clic sur les boutons, clic maintenu sur le robinet bleu pour verser. Glisser pour regarder autour, molette pour zoomer.',
  vue: {pos: [-0.06, 1.32, 0.18], look: [-0.06, 1.24, -0.6], fov: 58},
  construire(L) {
    const {T, std, verre, chrome, add, tex, lathe, imprime, fr} = L;
    const Kw = 1e-14, Va = 20.0, ca = 0.100, cb = 0.100, VMAX = 25, DROP = 0.05;
    const ACIDES = [{nom: 'HCl (acide fort)', pKa: -3}, {nom: 'CH₃COOH (pKa = 4,76)', pKa: 4.76}];
    let iAcide = 0;
    function pH(Vb) {
      const Vt = Va + Vb, Ca = ca * Va / Vt, Na = cb * Vb / Vt, Ka = 10 ** -ACIDES[iAcide].pKa;
      let lo = -15, hi = 1;
      for (let k = 0; k < 70; k++) { const m = (lo + hi) / 2, h = 10 ** m; if (h + Na - Kw / h - Ca * Ka / (Ka + h) > 0) hi = m; else lo = m; }
      return -(lo + hi) / 2;
    }
    let versé = 0, enVol = 0, file = 0, ouvert = false, tGoutte = 0, points = [];
    /* ---------- Paillasse ---------- */
    add(new T.BoxGeometry(1.6, 0.82, 0.62), L.bois([205, 165, 115], [3, 1]), 0, 0.41, -0.56);
    add(new T.BoxGeometry(1.64, 0.035, 0.68), std(0x2e2924, 0.45, 0, {envMapIntensity: 0.4}), 0, 0.8825, -0.58);
    add(new T.BoxGeometry(1.6, 0.09, 0.02), std(0x2e3236, 0.8), 0, 0.045, -0.255);
    for (const x of [-0.6, -0.2, 0.2, 0.6]) {
      add(new T.BoxGeometry(0.385, 0.7, 0.014), L.bois([214, 172, 120], [1, 1.5], 0.45), x, 0.45, -0.245);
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
      g.fillStyle = '#fff'; g.font = '600 34px Inter, system-ui, sans-serif';
      for (let v = 10; v <= 100; v += 10) {
        const big = v % 20 === 0; g.fillRect(70, y(v) - 2, big ? 70 : 45, 4);
        if (big && v < 100) g.fillText(String(v), 150, y(v) + 12);
      }
      g.font = '600 30px Inter, system-ui, sans-serif'; g.fillText('100 mL', 80, y(100) - 18);
      g.font = '22px Inter, system-ui, sans-serif'; g.fillText('APPROX.', 92, h - 30);
    }), 0, Y0 + HB / 2, Z0);
    const liqMat = new T.MeshPhysicalMaterial({color: 0xcfe3f5, roughness: 0.04, transparent: true, opacity: 0.5, depthWrite: false, clearcoat: 1, envMapIntensity: 1.5});
    const gLiq = new T.CylinderGeometry(RL, RL, 1, 40); gLiq.translate(0, 0.5, 0);
    const liq = add(gLiq, liqMat, 0, YL, Z0); liq.renderOrder = 1;
    const surfBecher = add(new T.TorusGeometry(RL - 0.0003, 0.0007, 8, 40), std(0xb8c6d2, 0.2, 0, {transparent: true, opacity: 0.7}), 0, YL, Z0);
    surfBecher.rotation.x = Math.PI / 2;
    const barreau = new T.Group(); barreau.position.set(0, Y0 + 0.0065, Z0); L.labG.add(barreau);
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
      g.fillText(fr(pH(versé), 2), 400, 175); g.font = '600 48px Inter, system-ui, sans-serif'; g.fillText('pH', 490, 175);
      g.font = '36px Inter, system-ui, sans-serif'; g.fillText('25,0 °C', 490, 235); g.textAlign = 'left';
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
    const robinet = new T.Group(); robinet.position.set(0, 1.078, Z0 + 0.019); L.labG.add(robinet);
    add(new T.BoxGeometry(0.036, 0.009, 0.004), std(0x1747a0, 0.4), 0, 0, 0, robinet);
    add(new T.CylinderGeometry(0.0045, 0.0045, 0.006, 16), std(0x1747a0, 0.4), 0, 0, 0, robinet).rotation.x = Math.PI / 2;
    const hitRob = new T.Mesh(new T.SphereGeometry(0.035, 12, 8), new T.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}));
    hitRob.position.copy(robinet.position); hitRob.name = 'robinet'; L.labG.add(hitRob);
    L.cible(hitRob, () => { ouvert = true; majVisuel(); }, () => { ouvert = false; majVisuel(); });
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
            g.save(); g.translate(170, y + 18); g.scale(sx, 1); g.font = '600 64px Inter, system-ui, sans-serif'; g.fillText(String(i / 10), 0, 0); g.restore();
          }
        }
        g.save(); g.translate(172, 80); g.scale(sx, 1); g.font = '600 40px Inter, system-ui, sans-serif'; g.fillText('mL', 0, 0); g.restore();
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
        g.fillStyle = '#15191d'; g.font = '600 54px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(titre, w / 2, 100);
        g.font = '40px Inter, system-ui, sans-serif'; lignes.forEach((l, i) => g.fillText(l, w / 2, 170 + i * 56));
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

    /* ---------- Panneau de mesure ---------- */
    const panG = new T.Group(); L.placer(panG, -0.43, 1.30, -0.68, 0.38); L.labG.add(panG);
    // moniteur d'acquisition sur pied
    add(new T.BoxGeometry(0.5, 0.36, 0.025), std(0x1c1f23, 0.35, 0.3), 0, 0, -0.014, panG);
    add(new T.BoxGeometry(0.05, 0.3, 0.025), L.metal(0x9ea4aa), 0, -0.27, -0.04, panG);
    add(new T.BoxGeometry(0.2, 0.012, 0.14), L.metal(0x9ea4aa), 0, -0.42, -0.02, panG);
    L.ombre(-0.43, 0.9, -0.68, 0.3, 0.2);
    const pan = L.panneau(0.48, 0.34, 1024, 726, panG); const px = pan.userData.g;
    const F = 'Inter, system-ui, sans-serif';
    function drawPanel() {
      const V = versé, W = 1024, H = 726;
      px.fillStyle = '#101418'; px.fillRect(0, 0, W, H);
      px.fillStyle = '#9aa5ae'; px.font = `500 24px ${F}`; px.fillText('SUIVI PH-MÉTRIQUE', 36, 50);
      px.fillStyle = '#c9d1d7'; px.font = `400 22px ${F}`;
      px.fillText('Acide : ' + ACIDES[iAcide].nom + ' · c = 0,100 mol·L⁻¹ · V = 20,0 mL', 36, 88);
      px.fillText('Titrant : soude · c = 0,100 mol·L⁻¹ · indicateur : phénolphtaléine', 36, 118);
      px.fillStyle = '#9aa5ae'; px.font = `500 20px ${F}`; px.fillText('PH', 36, 172); px.fillText('V VERSÉ', 420, 172);
      px.fillStyle = '#f0a43a'; px.font = `600 84px ${F}`; px.fillText(fr(pH(V), 2), 36, 252);
      px.fillStyle = '#e7ebee'; px.font = `500 64px ${F}`; px.fillText(fr(V, 2) + ' mL', 420, 248);
      const x0 = 90, x1 = 990, y0 = 680, y1 = 300, X = v => x0 + (x1 - x0) * v / VMAX, Y = p => y0 - (y0 - y1) * p / 14;
      px.strokeStyle = 'rgba(255,255,255,.08)'; px.lineWidth = 1; px.font = `400 19px ${F}`; px.fillStyle = '#7f8a93';
      for (let p = 0; p <= 14; p += 2) { px.beginPath(); px.moveTo(x0, Y(p)); px.lineTo(x1, Y(p)); px.stroke(); px.fillText(p, x0 - 34, Y(p) + 7); }
      for (let v = 0; v <= VMAX; v += 5) { px.beginPath(); px.moveTo(X(v), y0); px.lineTo(X(v), y1); px.stroke(); px.fillText(v, X(v) - 8, y0 + 28); }
      px.fillText('pH', x0 - 34, y1 - 14); px.fillText('V (mL)', x1 - 60, y0 + 28);
      px.strokeStyle = 'rgba(255,255,255,.25)'; px.strokeRect(x0, y1, x1 - x0, y0 - y1);
      px.strokeStyle = '#5fb3e6'; px.lineWidth = 3; px.beginPath();
      points.forEach(([v, p], k) => { if (k) px.lineTo(X(v), Y(p)); else px.moveTo(X(v), Y(p)); }); px.stroke();
      pan.userData.t.needsUpdate = true;
      drawLCD();
    }

    for (const [x, z, w, d] of [[0, -0.565, 0.24, 0.28], [0.3, -0.47, 0.18, 0.22], [-0.48, -0.8, 0.11, 0.11], [-0.38, -0.8, 0.11, 0.11], [-0.27, -0.8, 0.11, 0.11], [0.52, -0.74, 0.11, 0.11], [-0.14, -0.78, 0.12, 0.12], [0.16, -0.6, 0.18, 0.28]]) L.ombre(x, 0.9, z, w, d);
    /* ---------- Console de commande ---------- */
    const pupitre = L.grille({cols: 2, rows: 3, w: 0.32, h: 0.17, pw: 300, ph: 104, socle: true, titre: 'Commandes', cells: [
      {t: 'Verser\nmaintenir', on: () => ouvert, down: () => { ouvert = true; majVisuel(); }, up: () => { ouvert = false; majVisuel(); }},
      {t: '+ 1 goutte', down: () => { file += 1; }},
      {t: '+ 0,5 mL', down: () => { file += 10; }},
      {t: () => 'Acide\n' + (iAcide ? 'CH₃COOH' : 'HCl'), down: () => { iAcide = (iAcide + 1) % ACIDES.length; reset(); }},
      {t: 'Recommencer', danger: true, down: () => reset()},
      null]});
    pupitre.name = 'pupitre';
    L.placer(pupitre, -0.4, 0.985, -0.43, 0.3, -0.62);
    L.ombre(-0.4, 0.9, -0.43, 0.38, 0.18);
    L.placerMenu(-0.34, 0.95, -0.36, 0.3, -0.62);
    L.placerJournal(0.45, 1.36, -0.64, -0.4);

    /* ---------- État du dosage ---------- */
    const gouttes = [];
    const gG = new T.SphereGeometry(0.0022, 10, 8);
    const mG = new T.MeshPhysicalMaterial({color: 0xeef6ff, roughness: 0.02, transparent: true, opacity: 0.7, clearcoat: 1});
    function reset() {
      versé = 0; enVol = 0; file = 0; ouvert = false;
      for (const d of gouttes) L.labG.remove(d); gouttes.length = 0;
      points = [[0, pH(0)]]; majVisuel(); drawPanel();
    }
    function lancerGoutte() {
      if (versé + enVol + DROP > VMAX + 1e-9) return false;
      const d = new T.Mesh(gG, mG); d.position.set(0, 1.032, Z0); d.userData.v = 0;
      L.labG.add(d); gouttes.push(d); enVol += DROP; return true;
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
    this.maj = (dt) => {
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
          L.labG.remove(d); gouttes.splice(i, 1); enVol -= DROP; versé = Math.round((versé + DROP) * 100) / 100;
          points.push([versé, pH(versé)]); change = true;
        }
      }
      majVisuel();
      if (change) drawPanel();
    };
    window.labo = {fixer: v => { versé = v; points.push([v, pH(v)]); drawPanel(); }, verser: n => { file += n; }, etat: () => ({versé, enVol, file})};
    reset();
  }
});
