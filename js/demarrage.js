/* Life & Home Hub : Démarrage. Chargé par life-home-hub.html, dans l'ordre des fichiers js/. */
'use strict';

/* ============================================================
   Démarrage
   ============================================================ */
const state = load();
const firstRun = !!state.seeded;
delete state.seeded;
const ui = { view: null, q: '', hit: null, status: 'all', cat: 'all', sort: 'date', mode: state.settings.listMode === 'table' ? 'table' : 'cards', weekOff: 0, note: '', animate: true, booted: false };
if (window.__HUB_TEST__) { window.__HUB_TEST__({ state, ui, ficheHTML, periodOf, wear, passStatus, fmt, parse, today, addDays, addPeriod, daysBetween, normalize, parseState, statusOf, rollAuto, applyDone, applyPostpone, buildProjection, annualCost, costText, odoOf, kmInfo, kmStatus, kmLead, odoEstimate, relLabel, trackLine, viewHTML, VIEWS, SPACES, spaceOf, navOrder, seed, demoSplit, demoBatch, Q, meterSeries, meterStats, priceRise, logPrice, normalizeOdo, exportData, copiesToPrune, cancelInfo, cancelWatch, normContract, LIFE, SEARCH: typeof SEARCH === 'undefined' ? null : SEARCH, merge3, agendaOf, SYNC, FILES, parseQuick, guessCat, smartLine, smartParse, smartText, smartApply, hourText, fmtWhen, UPDATE, NOTIFY: typeof NOTIFY === 'undefined' ? null : NOTIFY }); } else boot();

/* Premier affichage, synchronisation et minuteries (jamais dans les tests) */
function boot() {
  { const a = rollAuto(), b = LIFE.roll(), c = !state.settings.since; if (c) state.settings.since = Date.now(); if (a || b || c || firstRun) save(); }
  applyTheme();
  if (!location.hash) history.replaceState(null, '', '#/semaine');
  route();
  ui.booted = true;
  AUTOFILE.init();
  SYNC.init(firstRun);
  UPDATE.init();
  setTimeout(() => NOTIFY.check(), 3000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') NOTIFY.check(); });
  /* Application installable et hors ligne : le service worker ne fonctionne qu'en http(s) (ex. localhost:8765) */
  /* Clavier du téléphone : les fenêtres du bas remontent au-dessus (iPhone ; Android le fait seul) */
  if (window.visualViewport) {
    const kb = () => { const h = window.innerHeight - visualViewport.height - visualViewport.offsetTop; document.documentElement.style.setProperty('--kb', h > 80 ? h + 'px' : '0px'); };
    visualViewport.addEventListener('resize', kb); visualViewport.addEventListener('scroll', kb);
  }
  /* Demande au navigateur de ne jamais effacer les données du hub pour gagner de la place */
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(e => console.warn('Service worker indisponible', e));
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove('preload')));
  /* Les graphiques mesurent le texte : on les redessine une fois la police chargée */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (charts.length && !formCtx) renderView(); });
  cleanDemo();
  if (firstRun) setTimeout(() => toast('Bienvenue dans ton hub !', 'Il est vide pour l’instant : lance le questionnaire ou ajoute ta première échéance.', null, 'info'), 700);
  /* Rafraîchit les statuts si la page reste ouverte (changement de jour) */
  setInterval(() => { const a = rollAuto(), b = LIFE.roll(); if (a || b) save(); if (!formCtx && !confirmResolve) renderAll(); NOTIFY.check(); }, 30 * 60 * 1000);
}
