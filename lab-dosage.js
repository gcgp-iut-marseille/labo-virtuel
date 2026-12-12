/* Labo 1 : TP2 de chimie des solutions (BUT1) — dosage acido-basique
   I titrage de la soude par l'hydrogénophtalate de potassium (indicateur coloré)
   II dosage pH-métrique de l'acide acétique dilué, III dosage pH-métrique de l'acide sulfurique dilué.
   Mêmes valeurs que la paillasse virtuelle 2D pour un même nom (paramètre ?nom= dans l'adresse). */
LAB.enregistrer('dosage', {
  titre: 'TP2 · Dosage acido-basique',
  aide: 'Choisissez la manipulation sur la console, clic maintenu sur le robinet bleu pour verser. Glisser pour regarder autour, molette pour zoomer.',
  vue: {pos: [-0.06, 1.32, 0.18], look: [-0.06, 1.24, -0.6], fov: 58},
  construire(L) {
    const {T, std, verre, chrome, add, tex, lathe, imprime, fr} = L;
    const KE = 1e-14, MKHP = 204.22, VMAX = 25, DROP = 0.05;
    function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
    function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    const nom = new URLSearchParams(location.search).get('nom') || '';
    const rnd = nom ? mulberry(hash(nom.toUpperCase())) : Math.random;
    const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    // valeurs cachées, tirées dans le même ordre que la paillasse 2D
    const S = {Cb: 0.0950 + 0.0050 * rnd(), Cac: 2.90 + 0.20 * rnd(), Csu: 0.96 + 0.07 * rnd(), off: 0.02 * gauss()};
    S.decal = (rnd() < 0.5 ? -1 : 1) * (0.25 + 0.2 * rnd()); // écart d'un pH-mètre non étalonné
    function alphas(h, Kas) { const n = Kas.length, t = []; for (let i = 0; i <= n; i++) { let x = Math.pow(h, n - i); for (let k = 0; k < i; k++) x *= Kas[k]; t.push(x); } const s = t.reduce((a, b) => a + b, 0); return t.map(x => x / s); }
    function pHsolve(acids, Na) {
      const f = lh => { const h = Math.pow(10, lh); let neg = KE / h; for (const [C, K] of acids) { const a = alphas(h, K); neg += C * a.reduce((s, x, i) => s + i * x, 0); } return h + Na - neg; };
      let a = -14.5, b = 1.5; for (let i = 0; i < 70; i++) { const m = (a + b) / 2; if (f(m) > 0) b = m; else a = m; } return -(a + b) / 2;
    }
    const MANIPS = [
      {titre: 'I · Titrage de la soude par le KHP', court: 'I · Soude / KHP', pHm: false, vol: 20},
      {titre: 'II · Dosage de l’acide acétique', court: 'II · Acide acétique', pHm: true, vol: 32},
      {titre: 'III · Dosage de l’acide sulfurique', court: 'III · Acide sulfurique', pHm: true, vol: 35}];
    let iM = 0, essai = 1, cal = false, ind = false, mKHP = 0.2042;
    const M = () => MANIPS[iM];
    const nouvelleMasse = () => { mKHP = Math.min(0.212, Math.max(0.196, 0.2042 * (1 + 0.015 * gauss()))); };
    function pH(V) {
      if (iM === 0) { const Vt = 20 + V; return pHsolve([[mKHP / MKHP * 1000 / Vt, [Math.pow(10, -5.41)]]], S.Cb * V / Vt); }
      if (iM === 1) return pHsolve([[S.Cac / 5 * 2 / (32 + V), [Math.pow(10, -4.75)]]], S.Cb * V / (32 + V));
      return pHsolve([[S.Csu / 5 * 5 / (35 + V), [1e3, Math.pow(10, -1.99)]]], S.Cb * V / (35 + V));
    }
    const pHlu = V => pH(V) + (cal ? S.off : S.decal);
    let versé = 0, enVol = 0, file = 0, ouvert = false, tGoutte = 0, points = [];
    const reparent = (n0, grp) => { const ch = L.labG.children.slice(n0); for (const o of ch) grp.add(o); L.labG.add(grp); };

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

    const grpBecher = new T.Group(), grpElec = new T.Group(), grpErlen = new T.Group();
    let n0 = L.labG.children.length;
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
    reparent(n0, grpBecher);
    const barreau = new T.Group(); barreau.position.set(0, Y0 + 0.0065, Z0); L.labG.add(barreau);
    add(new T.CylinderGeometry(0.003, 0.003, 0.016, 12), std(0xf7f7f7, 0.35), 0, 0, 0, barreau).rotation.z = Math.PI / 2;

    n0 = L.labG.children.length;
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
    reparent(n0, grpElec);
    add(new T.BoxGeometry(0.12, 0.05, 0.15), std(0x3a4047, 0.5), 0.3, 0.925, -0.47);
    const lcdTex = tex(512, 256, () => {});
    const lcd = add(new T.PlaneGeometry(0.09, 0.045), new T.MeshBasicMaterial({map: lcdTex, toneMapped: false}), 0.3, 0.9505, -0.478);
    lcd.rotation.x = -Math.PI / 2;
    for (const x of [0.27, 0.3, 0.33]) add(new T.CylinderGeometry(0.006, 0.006, 0.004, 16), std(0x9aa3ab, 0.4), x, 0.952, -0.427);
    function drawLCD() {
      const g = lcdTex.userData.c.getContext('2d');
      g.fillStyle = '#9fb59a'; g.fillRect(0, 0, 512, 256);
      g.fillStyle = '#1c241b'; g.font = 'bold 120px ui-monospace,monospace'; g.textAlign = 'right';
      g.fillText(M().pHm ? fr(pHlu(versé), 2) : '- - -', 400, 175); g.font = '600 48px Inter, system-ui, sans-serif'; g.fillText('pH', 490, 175);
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

    /* ---------- Erlenmeyer de 100 mL (manipulation I) ---------- */
    const E0 = 0.031, EN = 0.0125, EH = 0.075, EB = 0.003;
    n0 = L.labG.children.length;
    add(lathe([[0, 0], [E0, 0], [E0 + 0.002, 0.004], [EN, EH], [EN - 0.001, 0.087], [EN + 0.0005, 0.09]], 48), verre, 0, Y0, Z0);
    reparent(n0, grpErlen);
    const rE = h => (E0 - 0.0015) - (E0 - EN - 0.0015) * Math.min(1, h / (EH - EB));
    const volE = h => Math.PI / 3 * h * ((E0 - 0.0015) ** 2 + (E0 - 0.0015) * rE(h) + rE(h) ** 2) * 1e6; // mL
    const hE = v => { let a = 0, b = EH - EB; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (volE(m) < v) a = m; else b = m; } return (a + b) / 2; };
    const liqE = new T.Mesh(new T.BufferGeometry(), liqMat); liqE.position.set(0, Y0 + EB, Z0); liqE.renderOrder = 1; grpErlen.add(liqE);
    let hLiqE = -1;
    function majErlen(v) { const h = hE(v); if (Math.abs(h - hLiqE) < 1e-5) return; hLiqE = h; liqE.geometry.dispose(); liqE.geometry = lathe([[0, 0], [rE(0), 0], [rE(h), h], [0, h]], 40); }

    /* ---------- Balance de précision ---------- */
    add(new T.BoxGeometry(0.19, 0.07, 0.25), std(0xf1f1ee, 0.45), 0.5, 0.935, -0.66);
    add(new T.BoxGeometry(0.19, 0.03, 0.05), std(0xe4e4e0, 0.45), 0.5, 0.92, -0.515);
    add(new T.CylinderGeometry(0.06, 0.06, 0.006, 40), L.metal(0xd0d3d6, 0.3), 0.5, 0.973, -0.67);
    const coupelle = add(lathe([[0, 0], [0.028, 0], [0.034, 0.008]], 24), std(0xf7f7f7, 0.5, 0, {side: T.DoubleSide}), 0.5, 0.976, -0.67);
    const balTex = tex(512, 128, () => {});
    const balLcd = add(new T.PlaneGeometry(0.11, 0.028), new T.MeshBasicMaterial({map: balTex, toneMapped: false}), 0.5, 0.932, -0.4895);
    balLcd.rotation.x = -0.5;
    function drawBalance() {
      const g = balTex.userData.g; g.fillStyle = '#10151a'; g.fillRect(0, 0, 512, 128);
      g.fillStyle = '#7fe0a0'; g.font = '600 84px ui-monospace, Menlo, monospace'; g.textAlign = 'right';
      g.fillText(iM === 0 ? fr(mKHP, 4) : '0,0000', 440, 98); g.font = '600 40px Inter, system-ui, sans-serif'; g.fillText('g', 496, 98);
      balTex.needsUpdate = true; coupelle.visible = iM === 0;
    }

    /* ---------- Flacons et verrerie d'appoint ---------- */
    function etiquetteFlacon(r, h, y, x, z, titre, lignes, bord = '#c8102e') {
      imprime(r + 0.0006, h, 1.7, tex(512, 384, (g, w, hh) => {
        g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, w, hh); g.strokeStyle = bord; g.lineWidth = 8; g.strokeRect(14, 14, w - 28, hh - 28);
        g.fillStyle = '#15191d'; g.font = '600 52px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(titre, w / 2, 96);
        g.font = '400 36px Inter, system-ui, sans-serif'; lignes.forEach((l, i) => g.fillText(l, w / 2, 160 + i * 50));
      }), x, y, z);
    }
    function flacon(x, z, mat, rb, hb, rn, hn, capCol, titre, lignes) {
      add(lathe([[0, 0], [rb - 0.004, 0], [rb, 0.004], [rb, hb], [rb * 0.62, hb + 0.026], [rn, hb + 0.036], [rn, hb + 0.036 + hn]], 40), mat, x, 0.9, z);
      add(new T.CylinderGeometry(rn + 0.003, rn + 0.003, 0.022, 24), std(capCol, 0.5), x, 0.9 + hb + 0.036 + hn + 0.008, z);
      etiquetteFlacon(rb, hb * 0.55, 0.9 + hb * 0.48, x, z, titre, lignes);
    }
    const ambre = new T.MeshPhysicalMaterial({color: 0x7a3a08, roughness: 0.08, transparent: true, opacity: 0.82, clearcoat: 1, depthWrite: false});
    const pe = std(0xf1f0ea, 0.55, 0, {transparent: true, opacity: 0.92});
    flacon(-0.6, -0.8, ambre, 0.032, 0.12, 0.013, 0.02, 0x1b1d20, 'CH₃COOH', ['acide acétique', 'c ≈ 3 mol·L⁻¹']);
    flacon(-0.5, -0.8, ambre, 0.032, 0.12, 0.013, 0.02, 0x1b1d20, 'H₂SO₄', ['acide sulfurique', 'c ≈ 1 mol·L⁻¹']);
    flacon(-0.39, -0.8, pe, 0.036, 0.13, 0.014, 0.02, 0x1d5fbf, 'NaOH', ['soude', 'c ≈ 0,1 mol·L⁻¹']);
    // pot d'hydrogénophtalate de potassium (solide)
    add(new T.CylinderGeometry(0.03, 0.03, 0.08, 40), std(0xf4f3ee, 0.5), -0.28, 0.94, -0.8);
    add(new T.CylinderGeometry(0.032, 0.032, 0.02, 40), std(0x2b2f34, 0.5), -0.28, 0.99, -0.8);
    etiquetteFlacon(0.03, 0.05, 0.94, -0.28, -0.8, 'KHP', ['hydrogénophtalate', 'M = 204,22 g·mol⁻¹'], '#1f4f9e');
    // solutions étalons de pH
    for (const [x, pHv, cap, coul] of [[-0.205, 4, 0xc0392b, '#c0392b'], [-0.15, 7, 0x2f8f4f, '#2f8f4f']]) {
      add(lathe([[0, 0], [0.02, 0], [0.022, 0.003], [0.022, 0.07], [0.012, 0.085], [0.009, 0.09]], 32), pe, x, 0.9, -0.8);
      add(new T.CylinderGeometry(0.011, 0.011, 0.016, 20), std(cap, 0.45), x, 0.998, -0.8);
      etiquetteFlacon(0.022, 0.04, 0.935, x, -0.8, 'pH ' + pHv, ['tampon', 'étalon'], coul);
    }
    // fioles jaugées de 25 mL (solutions diluées)
    for (const [x, titre] of [[-0.07, 'CH₃COOH'], [0.0, 'H₂SO₄']]) {
      add(lathe([[0, 0], [0.024, 0], [0.026, 0.006], [0.024, 0.03], [0.006, 0.05], [0.0055, 0.11], [0.0065, 0.112]], 40), verre, x, 0.9, -0.8);
      const lq = add(lathe([[0, 0.0015], [0.0235, 0.0015], [0.0245, 0.006], [0.0225, 0.03], [0.0045, 0.05], [0.0045, 0.095], [0, 0.095]], 32), new T.MeshPhysicalMaterial({color: 0xe3eef7, roughness: 0.05, transparent: true, opacity: 0.4, depthWrite: false}), x, 0.9, -0.8); lq.renderOrder = 1;
      add(new T.TorusGeometry(0.0058, 0.0004, 6, 24), std(0xffffff, 0.4), x, 0.995, -0.8).rotation.x = Math.PI / 2;
      add(new T.CylinderGeometry(0.0075, 0.0075, 0.012, 16), std(0x2f8f4f, 0.5), x, 1.018, -0.8);
      etiquetteFlacon(0.025, 0.018, 0.912, x, -0.8, titre + ' dilué', ['fiole 25 mL'], '#555');
    }
    // pissette d'eau distillée
    add(lathe([[0, 0], [0.033, 0], [0.036, 0.006], [0.036, 0.14], [0.02, 0.16], [0.014, 0.165]], 40), std(0xf4f6f8, 0.5, 0, {transparent: true, opacity: 0.85}), 0.7, 0.9, -0.74);
    add(new T.CylinderGeometry(0.016, 0.016, 0.02, 24), std(0xf4f6f8, 0.5), 0.7, 1.075, -0.74);
    add(new T.TubeGeometry(new T.CatmullRomCurve3([[0, 0.185, 0], [0, 0.215, 0], [0.012, 0.232, 0.008], [0.045, 0.22, 0.03]].map(p => new T.Vector3(p[0] + 0.7, p[1] + 0.9, p[2] - 0.74))), 20, 0.0022, 8), std(0xf4f6f8, 0.5));
    for (const [x, z, w, d] of [[0, -0.565, 0.24, 0.28], [0.3, -0.47, 0.18, 0.22], [0.5, -0.62, 0.26, 0.34], [-0.6, -0.8, 0.1, 0.1], [-0.5, -0.8, 0.1, 0.1], [-0.39, -0.8, 0.11, 0.11], [-0.28, -0.8, 0.09, 0.09], [-0.205, -0.8, 0.06, 0.06], [-0.15, -0.8, 0.06, 0.06], [-0.07, -0.8, 0.07, 0.07], [0, -0.8, 0.07, 0.07], [0.7, -0.74, 0.11, 0.11], [0.16, -0.6, 0.18, 0.28]]) L.ombre(x, 0.9, z, w, d);

    /* ---------- Moniteur ---------- */
    const panG = new T.Group(); L.placer(panG, -0.43, 1.30, -0.68, 0.38); L.labG.add(panG);
    add(new T.BoxGeometry(0.5, 0.36, 0.025), std(0x1c1f23, 0.35, 0.3), 0, 0, -0.014, panG);
    add(new T.BoxGeometry(0.05, 0.3, 0.025), L.metal(0x9ea4aa), 0, -0.27, -0.04, panG);
    add(new T.BoxGeometry(0.2, 0.012, 0.14), L.metal(0x9ea4aa), 0, -0.42, -0.02, panG);
    L.ombre(-0.43, 0.9, -0.68, 0.3, 0.2);
    const pan = L.panneau(0.48, 0.34, 1024, 726, panG); const px = pan.userData.g;
    const F = 'Inter, system-ui, sans-serif';
    const couleur = () => { const f = ind ? 1 / (1 + 10 ** (9.1 - pH(versé))) : 0; return f > 0.6 ? 'rose' : f > 0.15 ? 'rose pâle' : 'incolore'; };
    function drawPanel() {
      const V = versé, W = 1024, H = 726, m = M();
      px.fillStyle = '#101418'; px.fillRect(0, 0, W, H);
      px.fillStyle = '#9aa5ae'; px.font = `500 24px ${F}`; px.fillText(('TP2 · ' + m.titre + ' · essai ' + essai).toUpperCase(), 36, 50);
      px.fillStyle = '#c9d1d7'; px.font = `400 22px ${F}`;
      const l1 = iM === 0 ? 'Erlenmeyer : m(KHP) = ' + fr(mKHP, 4) + ' g dans environ 20 mL d’eau distillée' :
        iM === 1 ? 'Bécher : 2,0 mL d’acide acétique dilué + environ 30 mL d’eau distillée' : 'Bécher : 5,0 mL d’acide sulfurique dilué + environ 30 mL d’eau distillée';
      px.fillText(l1, 36, 88);
      px.fillText('Burette : soude ' + (iM === 0 ? 'à environ 0,1 mol·L⁻¹ (à titrer)' : 'titrée en partie I') + ' · phénolphtaléine : ' + (ind ? 'ajoutée' : 'non'), 36, 118);
      if (!m.pHm) {
        px.fillStyle = '#9aa5ae'; px.font = `500 20px ${F}`; px.fillText('COULEUR DE LA SOLUTION', 36, 180);
        const c = couleur(); px.fillStyle = c === 'incolore' ? '#e7ebee' : '#f06fb0'; px.font = `600 72px ${F}`; px.fillText(c, 36, 260);
        px.fillStyle = '#c9d1d7'; px.font = `400 26px ${F}`;
        ['Lisez le volume versé sur la burette, au bas du ménisque,', 'quand la teinte rose persiste après agitation.', ind ? '' : 'Ajoutez d’abord quelques gouttes de phénolphtaléine.'].forEach((t, i) => px.fillText(t, 36, 340 + i * 40));
        pan.userData.t.needsUpdate = true; drawLCD(); drawBalance(); return;
      }
      px.fillStyle = '#9aa5ae'; px.font = `500 20px ${F}`; px.fillText('PH' + (cal ? '' : ' (PH-MÈTRE NON ÉTALONNÉ)'), 36, 172); px.fillText('V VERSÉ', 420, 172);
      px.fillStyle = cal ? '#f0a43a' : '#ff8f7a'; px.font = `600 84px ${F}`; px.fillText(fr(pHlu(V), 2), 36, 252);
      px.fillStyle = '#e7ebee'; px.font = `500 64px ${F}`; px.fillText(fr(V, 2) + ' mL', 420, 248);
      const x0 = 90, x1 = 990, y0 = 680, y1 = 300, X = v => x0 + (x1 - x0) * v / VMAX, Y = p => y0 - (y0 - y1) * Math.max(0, Math.min(14, p)) / 14;
      px.strokeStyle = 'rgba(255,255,255,.08)'; px.lineWidth = 1; px.font = `400 19px ${F}`; px.fillStyle = '#7f8a93';
      for (let p = 0; p <= 14; p += 2) { px.beginPath(); px.moveTo(x0, Y(p)); px.lineTo(x1, Y(p)); px.stroke(); px.fillText(p, x0 - 34, Y(p) + 7); }
      for (let v = 0; v <= VMAX; v += 5) { px.beginPath(); px.moveTo(X(v), y0); px.lineTo(X(v), y1); px.stroke(); px.fillText(v, X(v) - 8, y0 + 28); }
      px.fillText('pH', x0 - 34, y1 - 14); px.fillText('V (mL)', x1 - 60, y0 + 28);
      px.strokeStyle = 'rgba(255,255,255,.25)'; px.strokeRect(x0, y1, x1 - x0, y0 - y1);
      px.strokeStyle = '#5fb3e6'; px.lineWidth = 3; px.beginPath();
      points.forEach(([v, p], k) => { if (k) px.lineTo(X(v), Y(p)); else px.moveTo(X(v), Y(p)); }); px.stroke();
      pan.userData.t.needsUpdate = true;
      drawLCD(); drawBalance();
    }

    /* ---------- Console de commande ---------- */
    const choisir = i => { iM = i; essai = 1; nouvelEssai(false); };
    const pupitre = L.grille({cols: 3, rows: 3, w: 0.42, h: 0.2, pw: 300, ph: 104, socle: true, titre: 'TP2 · Commandes', cells: [
      {t: 'I · Soude\npar le KHP', on: () => iM === 0, down: () => choisir(0)},
      {t: 'II · Acide\nacétique', on: () => iM === 1, down: () => choisir(1)},
      {t: 'III · Acide\nsulfurique', on: () => iM === 2, down: () => choisir(2)},
      {t: 'Verser\nmaintenir', on: () => ouvert, down: () => { ouvert = true; majVisuel(); }, up: () => { ouvert = false; majVisuel(); }},
      {t: '+ 1 goutte', down: () => { file += 1; }},
      {t: '+ 0,5 mL', down: () => { file += 10; }},
      {t: 'Phénol-\nphtaléine', on: () => ind, down: () => { ind = true; majVisuel(); drawPanel(); }},
      {t: () => cal ? 'pH-mètre\nétalonné' : 'Étalonner\npH 7 puis pH 4', on: () => cal, down: () => { if (!cal) { cal = true; log('tp2', 'pH-mètre étalonné avec les tampons pH 7 puis pH 4'); points = points.map(([v]) => [v, pHlu(v)]); drawPanel(); } }},
      {t: 'Nouvel essai\nburette à zéro', down: () => { essai++; nouvelEssai(true); }}]});
    pupitre.name = 'pupitre';
    L.placer(pupitre, -0.36, 0.995, -0.42, 0.3, -0.62);
    L.ombre(-0.36, 0.9, -0.42, 0.48, 0.2);
    L.placerMenu(-0.06, 0.94, -0.36, 0.1, -0.62);
    L.placerJournal(0.45, 1.36, -0.64, -0.4);

    /* ---------- État du dosage ---------- */
    const gouttes = [];
    const gG = new T.SphereGeometry(0.0022, 10, 8);
    const mG = new T.MeshPhysicalMaterial({color: 0xeef6ff, roughness: 0.02, transparent: true, opacity: 0.7, clearcoat: 1});
    function nouvelEssai(garderInd) {
      versé = 0; enVol = 0; file = 0; ouvert = false; ind = false;
      for (const d of gouttes) L.labG.remove(d); gouttes.length = 0;
      if (iM === 0) nouvelleMasse();
      points = M().pHm ? [[0, pHlu(0)]] : [];
      grpBecher.visible = grpElec.visible = iM > 0; grpErlen.visible = iM === 0;
      log('tp2', M().titre + ', essai ' + essai + (iM === 0 ? ' (m = ' + fr(mKHP, 4) + ' g)' : ''));
      majVisuel(); drawPanel();
    }
    function lancerGoutte() {
      if (versé + enVol + DROP > VMAX + 1e-9) return false;
      const d = new T.Mesh(gG, mG); d.position.set(0, 1.032, Z0); d.userData.v = 0;
      L.labG.add(d); gouttes.push(d); enVol += DROP; return true;
    }
    const volTot = () => M().vol + versé;
    const surface = () => iM === 0 ? Y0 + EB + hE(volTot()) : YL + volTot() * KB;
    function majVisuel() {
      if (iM === 0) majErlen(volTot());
      else { liq.scale.y = volTot() * KB; surfBecher.position.y = surface(); }
      const niveau = BY + BL * Math.max(0, VMAX - versé - enVol) / VMAX;
      burLiq.scale.y = Math.max(0.0001, niveau - BY);
      menisque.position.y = niveau + 0.0007;
      const f = ind ? 1 / (1 + 10 ** (9.1 - pH(versé))) : 0;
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
          if (M().pHm) points.push([versé, pHlu(versé)]); change = true;
        }
      }
      majVisuel();
      if (change) drawPanel();
    };
    window.labo = {S, fixer: v => { versé = v; if (M().pHm) points.push([v, pHlu(v)]); majVisuel(); drawPanel(); }, verser: n => { file += n; }, choisir, etat: () => ({iM, versé, pH: pH(versé), Veq: [mKHP / MKHP / S.Cb * 1000, S.Cac / 5 * 2 / S.Cb, 2 * S.Csu / S.Cb]})};
    nouvelEssai(false);
  }
});
