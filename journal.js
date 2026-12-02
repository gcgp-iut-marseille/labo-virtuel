{
  const b = document.getElementById('xr'), info = document.getElementById('info');
  const pre = document.getElementById('log'), nlog = document.getElementById('nlog');
  window.journal = [];
  window.onJournal = null;
  window.log = (type, msg) => {
    const t = new Date().toTimeString().slice(0, 8);
    const l = t + ' [' + type + '] ' + String(msg);
    journal.push(l); if (journal.length > 200) journal.shift();
    pre.textContent = journal.join('\n'); nlog.textContent = journal.length;
    if (window.onJournal) try { onJournal(); } catch (_) {}
  };
  const dire = t => { info.textContent = t; log('info', t); };
  for (const k of ['error', 'warn']) {
    const orig = console[k].bind(console);
    console[k] = (...a) => { orig(...a); log(k, a.map(x => x && x.message ? x.message : x).join(' ')); };
  }
  window.addEventListener('error', e => log('ERREUR', (e.message || 'ressource non chargée : ' + (e.target && (e.target.src || e.target.href))) + (e.lineno ? ' (' + (e.filename || '').split('/').pop() + ', ligne ' + e.lineno + ')' : '')), true);
  window.addEventListener('unhandledrejection', e => log('ERREUR', 'promesse rejetée : ' + (e.reason && e.reason.message || e.reason)));
  document.getElementById('copier').addEventListener('click', async () => {
    const txt = navigator.userAgent + '\n' + journal.join('\n');
    try { await navigator.clipboard.writeText(txt); dire('Journal copié : colle-le dans la conversation.'); }
    catch (_) { const r = document.createRange(); r.selectNodeContents(pre); getSelection().removeAllRanges(); getSelection().addRange(r); dire('Copie automatique refusée : le journal est sélectionné, fais Copier.'); }
  });
  log('info', 'Page chargée — ' + navigator.userAgent);
  let rep = false;
  setTimeout(() => { if (!rep) { b.textContent = 'VR bloquée ici'; dire("Le navigateur ne répond pas sur WebXR (" + (window.top !== window ? 'page intégrée' : 'page directe') + ")."); } }, 3000);
  if (!navigator.xr) { rep = true; b.textContent = 'WebXR absent'; dire('WebXR absent : mode souris uniquement.'); }
  else navigator.xr.isSessionSupported('immersive-vr').then(ok => {
    rep = true; b.disabled = !ok; b.textContent = ok ? 'Entrer dans le labo (VR)' : 'VR indisponible ici';
    if (!ok) dire('Pas de VR dans ce navigateur : mode souris uniquement.');
  }).catch(e => { rep = true; b.textContent = 'VR bloquée ici'; dire('WebXR refusé : ' + e.message); });
}
