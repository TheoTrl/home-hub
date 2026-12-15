/* Life & Home Hub : Stockage local, Sauvegarde automatique dans un fichier, Synchronisation entre appareils, Pièces jointes, Notification du matin, application fermée. Chargé par life-home-hub.html, dans l'ordre des fichiers js/. */
'use strict';

/* ============================================================
   Stockage local
   ============================================================ */
/* Ce qui est enregistré (sert aussi aux copies de secours) */
const stored = () => ({ items: state.items, settings: state.settings, life: state.life, odo: state.odo, savedAt: state.savedAt });
/* Kilométrage relevé à la main, par véhicule : { « Voiture » : { km, date, perYear } } (perYear : km par an, facultatif) */
function normalizeOdo(o) {
  const r = {};
  if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (k && v && +v.km > 0) r[String(k).slice(0, 60)] = { km: Math.round(+v.km), date: ISO.test(v.date || '') ? v.date : fmt(today()), ...(+v.perYear > 0 ? { perYear: Math.round(+v.perYear) } : {}) };
  return r;
}
function normSettings(x) {
  const s = { ...DEFAULT_SETTINGS, ...(x && typeof x === 'object' ? x : {}) }, days = (v, min, max, d) => Math.min(max, Math.max(min, Math.round(+v) || d));
  s.urgentDays = days(s.urgentDays, 1, 364, DEFAULT_SETTINGS.urgentDays);
  s.soonDays = Math.max(s.urgentDays + 1, days(s.soonDays, 2, 365, DEFAULT_SETTINGS.soonDays));
  if (s.theme !== 'light') s.theme = 'dark';
  if (!['nuit', 'noir', 'foret'].includes(s.look)) s.look = 'nuit';
  if (!['liste', 'agenda', 'focus'].includes(s.home)) s.home = 'liste';
  if (s.listMode !== 'table') s.listMode = 'cards';
  return s;
}
function parseState(s) {
  if (!s || !Array.isArray(s.items)) return null;
  return { items: s.items.map(normalize).filter(Boolean), settings: normSettings(s.settings), life: LIFE.normalizeLife(s.life), odo: normalizeOdo(s.odo), savedAt: s.savedAt || null };
}
function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    const s = raw && parseState(JSON.parse(raw));
    if (s) return s;
  } catch (e) { console.warn('Lecture du stockage impossible', e); }
  return { items: [], settings: { ...DEFAULT_SETTINGS }, life: LIFE.normalizeLife(null), odo: {}, savedAt: null, seeded: true };
}
let saveWarned = false, unsaved = false; // unsaved : une frappe attend encore son enregistrement différé
function save() {
  state.savedAt = Date.now();
  unsaved = false;
  AUTOFILE.schedule();
  SYNC.changed();
  try { localStorage.setItem(STORE_KEY, JSON.stringify(stored())); }
  catch (e) {
    if (!saveWarned) { saveWarned = true; toast('Sauvegarde locale indisponible', 'Le navigateur bloque le stockage : exporte tes données pour ne rien perdre.', null, 'warn'); }
  }
}
/* Remplace l'état en mémoire par un autre (restauration, enregistrement venu d'un autre onglet) */
function adopt(fresh) {
  Object.assign(state, fresh);
  ui.mode = state.settings.listMode === 'table' ? 'table' : 'cards';
  applyTheme();
}

/* Copies de secours : l'état d'avant chaque import, remplacement ou effacement, gardé dans ce navigateur */
function readBackups() {
  try {
    const a = JSON.parse(localStorage.getItem(BACKUP_KEY) || '[]');
    return Array.isArray(a) ? a.filter(b => b && b.id && Number.isFinite(+b.at) && b.state && Array.isArray(b.state.items)) : [];
  } catch (e) { return []; }
}
function writeBackups(list) {
  list = list.slice(0, BACKUP_MAX);
  do {
    try { if (list.length) localStorage.setItem(BACKUP_KEY, JSON.stringify(list)); else localStorage.removeItem(BACKUP_KEY); return true; }
    catch (e) { list.pop(); } // stockage plein : on renonce à la copie la plus ancienne
  } while (list.length);
  return false;
}
const backupOf = reason => ({ id: uid(), at: Date.now(), reason, state: stored(), questionnaire: Q.answers() });
function keepBackup(reason) {
  const b = backupOf(reason);
  return writeBackups([b, ...readBackups()]) ? b.id : null;
}
/* Restauration demandée : l'état remplacé part lui-même en copie de secours, pour rester réversible.
   Annulation juste après une action (ask = false) : simple retour en arrière, sans copie de plus. */
async function restoreBackup(id, ask = true) {
  const b = readBackups().find(x => x.id === id), fresh = b && parseState(b.state);
  if (!fresh) { toast('Restauration impossible', 'Cette copie de secours est introuvable ou illisible.', null, 'danger'); return; }
  if (ask && !(await askConfirm({ title: 'Restaurer cet état ?', text: `Le hub reviendra à son état du ${dfStamp.format(+b.at)} (${esc(b.reason)}). L’état actuel est gardé en copie de secours.`, ok: 'Restaurer' }))) return;
  writeBackups([...(ask ? [backupOf('avant la restauration')] : []), ...readBackups().filter(x => x.id !== id)]);
  adopt(fresh);
  if (b.questionnaire && b.questionnaire.p) Q.restore(b.questionnaire);
  rollAuto(); LIFE.roll(); save(); closeModal(); renderAll();
  if (ask) toast('État restauré', `${state.items.length} élément${pl(state.items.length)}, comme le ${dfStamp.format(+b.at)}.`);
}

/* Contenu d'une sauvegarde complète (export manuel et fichier de sauvegarde automatique) */
const exportData = () => ({ app: 'life-home-hub', version: 1, exportedAt: new Date().toISOString(), settings: state.settings, items: state.items, life: state.life, odo: state.odo, questionnaire: Q.answers() });

/* ============================================================
   Sauvegarde automatique dans un fichier (Chrome et Edge)
   Mode « dossier » (conseillé) : une copie par jour, life-home-hub-AAAA-MM-JJ.json, réécrite après chaque
   modification. On garde les 7 dernières copies et la plus récente de chaque mois : un effacement ou un
   mauvais import n'abîme que la copie du jour. Mode « fichier » (ancien) : un seul fichier réécrit à chaque fois.
   Le navigateur garde l'accès, mais redemande souvent l'accord après un redémarrage : statut « paused ».
   ============================================================ */
const COPY_RE = /^life-home-hub-(\d{4}-\d{2}-\d{2})\.json$/;
const copyName = d => `life-home-hub-${d}.json`;
/* Copies à supprimer parmi les noms d'un dossier : on garde les `days` plus récentes et la plus récente de chaque mois */
function copiesToPrune(names, days = 7) {
  const ds = [...new Set(names.map(n => (COPY_RE.exec(n) || [])[1]).filter(Boolean))].sort().reverse();
  const keep = new Set(ds.slice(0, days)), months = new Set();
  for (const d of ds) { const m = d.slice(0, 7); if (!months.has(m)) { months.add(m); keep.add(d); } }
  return ds.filter(d => !keep.has(d)).map(copyName);
}
const AUTOFILE = (() => {
  const META_KEY = 'lifehomehub.autofile.v1';
  const canDir = typeof window.showDirectoryPicker === 'function', canFile = typeof window.showSaveFilePicker === 'function';
  const supported = (canDir || canFile) && 'indexedDB' in window;
  let handle = null, kind = null, status = supported ? 'off' : 'unsupported', timer = null, writing = false, again = false, lastError = '', pruned = '';
  const meta = () => { try { return JSON.parse(localStorage.getItem(META_KEY) || '{}') || {}; } catch (e) { return {}; } };
  const setMeta = m => { try { localStorage.setItem(META_KEY, JSON.stringify({ ...meta(), ...m })); } catch (e) {} };
  function idb(mode, fn) {
    return new Promise((res, rej) => {
      const rq = indexedDB.open('lifehomehub', 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
      rq.onerror = () => rej(rq.error);
      rq.onsuccess = () => {
        const db = rq.result, tx = db.transaction('kv', mode), r = fn(tx.objectStore('kv'));
        tx.oncomplete = () => { db.close(); res(r && r.result); };
        tx.onerror = () => { db.close(); rej(tx.error); };
      };
    });
  }
  const rerender = () => { if (ui.view === 'settings' || ui.view === 'overview' || ui.view === 'semaine') renderView(); };
  async function init() {
    if (!supported) return;
    for (const k of ['dir', 'file']) {
      try { handle = (await idb('readonly', st => st.get(k))) || null; } catch (e) { handle = null; }
      if (handle) { kind = k; break; }
    }
    if (!handle) return;
    const p = await handle.queryPermission({ mode: 'readwrite' }).catch(() => 'denied');
    status = p === 'granted' ? 'on' : 'paused';
    if (status === 'on' && (state.savedAt || 0) > (meta().at || 0)) schedule(0);
    rerender();
  }
  /* Garde le dossier (ou le fichier) choisi pour les prochaines ouvertures, à la place de l'ancien */
  async function keep(h, k) {
    handle = h; kind = k; status = 'on'; pruned = ''; lastError = '';
    try { await idb('readwrite', st => st.put(h, k)); await idb('readwrite', st => st.delete(k === 'dir' ? 'file' : 'dir')); } catch (e) { /* servira jusqu'à la fermeture de la page */ }
    setMeta({ name: h.name, kind: k, at: 0 });
  }
  async function choose() {
    if (!canDir) return chooseFile();
    let h;
    try { h = await window.showDirectoryPicker({ id: 'lifehomehub', mode: 'readwrite' }); }
    catch (e) { if (e.name !== 'AbortError') toast('Dossier inaccessible', 'Le navigateur refuse ce dossier : crée un sous-dossier (par exemple « Sauvegardes hub » dans OneDrive) et choisis-le.', null, 'danger'); return; }
    await keep(h, 'dir');
    if (await write()) toast('Sauvegarde automatique activée', `Une copie par jour dans le dossier « ${h.name} », mise à jour à chaque modification.`);
    rerender();
  }
  async function chooseFile() {
    let h;
    try { h = await window.showSaveFilePicker({ suggestedName: 'life-home-hub-sauvegarde.json', types: [{ description: 'Sauvegarde Life & Home Hub', accept: { 'application/json': ['.json'] } }] }); }
    catch (e) { if (e.name !== 'AbortError') toast('Fichier inaccessible', 'Le navigateur a refusé ce fichier : choisis-en un autre.', null, 'danger'); return; }
    await keep(h, 'file');
    if (await write()) toast('Sauvegarde automatique activée', `Le hub écrit maintenant dans « ${h.name} » à chaque modification.`);
    rerender();
  }
  async function resume() {
    if (!handle) return choose();
    const p = await handle.requestPermission({ mode: 'readwrite' }).catch(() => 'denied');
    if (p !== 'granted') { toast('Accès refusé', 'Sans ton accord, le hub ne peut pas écrire dans ta sauvegarde.', null, 'warn'); return false; }
    status = 'on';
    if (await write()) toast('Sauvegarde automatique reprise', kind === 'dir' ? `Copie du jour à jour dans « ${handle.name} ».` : `Fichier « ${handle.name} » à jour.`);
    rerender();
    return true;
  }
  async function stop() {
    clearTimeout(timer); timer = null; handle = null; kind = null; status = 'off'; lastError = '';
    try { await idb('readwrite', st => st.delete('file')); await idb('readwrite', st => st.delete('dir')); } catch (e) {}
    try { localStorage.removeItem(META_KEY); } catch (e) {}
    toast('Sauvegarde automatique arrêtée', 'Les copies déjà écrites restent à leur place.', null, 'info');
    rerender();
  }
  function schedule(delay = 1500) {
    if (status !== 'on' && status !== 'error') return;
    clearTimeout(timer); timer = setTimeout(write, delay);
  }
  const put = async (fh, body) => { const w = await fh.createWritable(); await w.write(body); await w.close(); };
  /* Une fois par jour : retire les copies que la rotation ne garde pas */
  async function prune() {
    try {
      const names = [];
      for await (const n of handle.keys()) names.push(n);
      for (const n of copiesToPrune(names)) await handle.removeEntry(n).catch(() => {});
    } catch (e) { /* la rotation réessaiera demain */ }
  }
  async function write() {
    clearTimeout(timer); timer = null;
    if (!handle || (status !== 'on' && status !== 'error')) return false;
    if (writing) { again = true; return false; }
    writing = true;
    const was = status;
    try {
      const body = JSON.stringify(exportData(), null, 2);
      if (kind === 'dir') {
        const day = fmt(today());
        await put(await handle.getFileHandle(copyName(day), { create: true }), body);
        if (pruned !== day) { pruned = day; await prune(); }
      } else await put(handle, body);
      setMeta({ at: Date.now(), name: handle.name, kind });
      status = 'on'; lastError = '';
      if (was !== 'on') rerender();
      return true;
    } catch (e) {
      if (e.name === 'NotAllowedError' || e.name === 'SecurityError') status = 'paused';
      else { status = 'error'; lastError = e.message || String(e); }
      rerender();
      return false;
    } finally {
      writing = false;
      if (again) { again = false; schedule(300); }
    }
  }
  /* Copies datées du dossier, la plus récente d'abord ; null si l'accès est refusé */
  async function copies() {
    if (kind !== 'dir' || !handle) return [];
    if (status === 'paused' && !(await resume())) return null;
    const out = [];
    for await (const [n, h] of handle.entries()) {
      const m = COPY_RE.exec(n);
      if (m && h.kind === 'file') { const f = await h.getFile(); out.push({ name: n, day: m[1], size: f.size, at: f.lastModified, file: f }); }
    }
    return out.sort((a, b) => b.day.localeCompare(a.day));
  }
  /* La page passe en arrière-plan : on écrit tout de suite ce qui attendait */
  const flush = () => { if (timer && status === 'on') write(); };
  return { init, choose, resume, stop, schedule, flush, copies, status: () => status, kind: () => kind || meta().kind || 'file', canDir, error: () => lastError, info: meta, active: () => status === 'on' };
})();

/* ============================================================
   Synchronisation entre appareils
   Les données sont gardées dans un dépôt GitHub privé (fichier hub.json) que chaque appareil lit et écrit avec
   une clé d'accès collée dans les Paramètres. La clé reste dans ce navigateur : ni dans les données, ni dans l'export.
   Fusion « à trois » : la dernière version commune (base), celle d'ici (mine) et celle du dépôt (theirs).
   ============================================================ */
const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
/* Texte identique pour deux contenus identiques, quel que soit l'ordre des champs */
const canon = x => JSON.stringify(x, (k, v) => (isObj(v) ? Object.fromEntries(Object.keys(v).sort().map(q => [q, v[q]])) : v));
const sameData = (a, b) => a === b || canon(a) === canon(b);
/* mineWins : qui l'emporte si le même champ a changé des deux côtés ; clash.n compte ces cas */
function merge3(base, mine, theirs, mineWins = true, clash = { n: 0 }) {
  if (sameData(mine, theirs) || sameData(base, theirs)) return mine;
  if (sameData(base, mine)) return theirs;
  if (mine === undefined) return theirs; // supprimé ici mais modifié là-bas : on garde
  if (theirs === undefined) return mine;
  if (isObj(mine) && isObj(theirs)) {
    const b = isObj(base) ? base : {}, out = {};
    for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) { const v = merge3(b[k], mine[k], theirs[k], mineWins, clash); if (v !== undefined) out[k] = v; }
    return out;
  }
  if (Array.isArray(mine) && Array.isArray(theirs)) {
    const b = Array.isArray(base) ? base : [], all = [...b, ...mine, ...theirs], by = k => all.every(x => isObj(x) && x[k]);
    if (by('id')) return mergeLists(b, mine, theirs, x => x.id, mineWins, clash);
    if (by('w')) return mergeLists(b, mine, theirs, x => x.w, mineWins, clash).sort((x, y) => String(x.w).localeCompare(String(y.w))); // bilan sportif de la semaine
    const key = ['date', 'd'].find(by);
    if (!key && mine.length === theirs.length && mine.length === b.length) return mine.map((x, i) => merge3(b[i], x, theirs[i], mineWins, clash)); // jours de la semaine
    const out = mergeLists(b, mine, theirs, canon, mineWins, clash);
    if (!key) return out;
    const ref = [mine, theirs, b].find(a => a.length > 1 && a[0][key] !== a[a.length - 1][key]), down = ref ? ref[0][key] > ref[ref.length - 1][key] : key === 'date';
    return out.sort((x, y) => (down ? -1 : 1) * String(x[key]).localeCompare(String(y[key]))); // historique, prix
  }
  clash.n++;
  return mineWins ? mine : theirs;
}
function mergeLists(base, mine, theirs, key, mineWins, clash) {
  const idx = a => new Map(a.map(x => [key(x), x])), B = idx(base), M = idx(mine), T = idx(theirs);
  const lead = mineWins ? mine : theirs, other = mineWins ? theirs : mine, out = [], at = new Set();
  const one = k => merge3(B.get(k), M.get(k), T.get(k), mineWins, clash); // undefined : supprimé d'un côté, intact de l'autre
  for (const x of lead) { const k = key(x), v = at.has(k) ? undefined : one(k); if (v !== undefined) { out.push(v); at.add(k); } }
  other.forEach((x, i) => {
    const k = key(x), v = at.has(k) ? undefined : one(k); if (v === undefined) return;
    let p = -1; for (let j = i - 1; j >= 0 && p < 0; j--) p = out.findIndex(y => key(y) === key(other[j]));
    out.splice(p < 0 && i > 0 ? out.length : p + 1, 0, v); at.add(k);
  });
  return out;
}
/* Ce qui tombe dans les prochains mois, préparé pour la notification du matin et pour l'agenda */
function agendaOf() {
  const out = [], T = fmt(today()), max = fmt(addDays(today(), 400));
  const add = (id, k, d, t, x = '', more = {}) => { if (d && t && d <= max) out.push({ id, k, d, t: String(t).slice(0, 120), ...(x ? { x: String(x).slice(0, 300) } : {}), ...more }); };
  liveItems().filter(isReminder).forEach(i => add('i-' + i.id, 'item', i.nextDate, i.title, [CATS[i.cat].label, i.asset, costText(i)].filter(Boolean).join(' · '), { ...(i.time ? { h: i.time } : {}), ...(i.autoRenew ? { auto: true } : statusOf(i) === 'late' && i.nextDate >= T ? { late: true } : {}) }));
  liveItems().forEach(i => { const ci = cancelInfo(i); if (ci && !ci.missed && ci.by >= T) add('r-' + i.id, 'cancel', ci.by, `Résilier « ${i.title} » ?`, `Dernier jour avant la reconduction du ${fmtDate(ci.term)}`); });
  LIFE.birthdays(366).forEach(b => add(`b-${b.p.id}-${b.date.slice(0, 4)}`, 'bday', b.date, LIFE.bdayTitle(b), b.memory ? 'Jour de son anniversaire' : b.age ? `${b.age} ans` : ''));
  const l = state.life;
  l.outings.filter(o => !o.done && o.d >= T).forEach(o => add('o-' + o.id, 'outing', o.d, o.t || 'Sortie', [o.who, o.place].filter(Boolean).join(' · ')));
  l.salons.filter(x => x.date >= T && x.status !== 'fait' && x.status !== 'refuse').forEach(x => add('m-' + x.id, 'salon', x.date, x.name || 'Salon', [x.place, x.end && x.end !== x.date ? `jusqu’au ${fmtDate(x.end)}` : ''].filter(Boolean).join(' · ')));
  LIFE.upcomingSteps(400).forEach(x => add('s-' + x.i.id, 'step', x.i.d, x.i.t, x.src));
  return out.sort((a, b) => a.d.localeCompare(b.d));
}
/* Pour la notification du matin, à part de l'agenda (qui nourrit aussi Google Agenda) : séance et menu des 14 prochains jours,
   compléments du matin, courses urgentes. Une séance déjà cochée cette semaine n'est plus annoncée. */
function dailyOf() {
  const l = state.life, sp = l.sport, end = fmt(addDays(today(), 6 - ((today().getDay() + 6) % 7))), days = {}, c = (v, n = 80) => String(v || '').trim().slice(0, n);
  for (let k = 0; k < 14; k++) {
    const d = addDays(today(), k), i = (d.getDay() + 6) % 7, D = fmt(d), s = sp.days[i], m = l.meals[i], o = {};
    if (c(s.a) && !(D <= end && s.done)) o.s = c(s.a) + (+s.min ? ` (${+s.min} min)` : '');
    if (c(m.midi)) o.mi = c(m.midi); if (c(m.soir)) o.so = c(m.soir);
    days[D] = o;
  }
  return { days, supps: l.supps.filter(s => s.when === 'matin' && c(s.t)).map(s => c(s.t, 40) + (c(s.dose) ? ` (${c(s.dose, 20)})` : '')).slice(0, 6),
    courses: l.shopping.filter(i => i.u && !i.done && c(i.t)).map(i => c(i.t, 40)).slice(0, 8) };
}
const SYNC = (() => {
  const KEY = 'lifehomehub.sync.v1', BASE = 'lifehomehub.sync.base.v1', API = 'https://api.github.com', REPO = 'life-home-hub-data', FILE = 'hub.json', SCHEMA = 8; // SCHEMA : à augmenter quand un champ est ajouté aux données (un hub plus ancien l'effacerait)
  const LOCAL = ['theme', 'look', 'home', 'collapsed', 'listMode', 'notify', 'lastNotify', 'lastExport', 'exportSnooze', 'since', 'qLater']; // réglages propres à chaque appareil
  const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  let cfg = read(KEY), status = cfg ? 'idle' : 'off', error = '', timer = null, running = false, again = false, applying = false, typed = 0, remote = null;
  const keepCfg = x => { cfg = { ...cfg, ...x }; try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} };
  const set = (st, err = '') => { if (status === st && error === err) return; status = st; error = err; button(); if (ui.view === 'settings' && !busy()) renderView(); };
  const busy = () => !!formCtx || !!confirmResolve || unsaved || Date.now() - typed < 15000; // on n'applique rien pendant une saisie
  const enc = t => { const b = new TextEncoder().encode(t); let r = ''; for (let i = 0; i < b.length; i += 8192) r += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(r); };
  const dec = t => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s/g, '')), c => c.charCodeAt(0)));
  const fail = (msg, stop = false) => Object.assign(new Error(msg), { stop });
  async function api(path, opt = {}) {
    let r;
    try { r = await fetch(API + path, { cache: 'no-store', ...opt, headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + (opt.token || cfg.token), ...(opt.headers || {}) } }); }
    catch (e) { throw Object.assign(fail('Pas de connexion internet.'), { offline: true }); }
    if (r.status === 401) throw fail('La clé est refusée : elle a expiré ou a été supprimée. Crée-en une nouvelle.', true);
    if (r.status === 403 || r.status === 429) {
      if (r.headers.get('x-ratelimit-remaining') === '0' || r.status === 429) throw fail('GitHub demande une pause : nouvel essai dans quelques minutes.');
      throw fail('La clé n’a pas le droit d’écrire : il lui faut « Contents : Read and write » sur le dépôt ' + REPO + '.', true);
    }
    return r;
  }
  const url = p => `/repos/${cfg.repo}/contents/${p}`;
  async function readFile(p, etag) {
    const r = await api(url(p), etag ? { headers: { 'If-None-Match': etag } } : {});
    if (r.status === 304) return { same: true };
    if (r.status === 404) return { sha: null, text: null };
    if (!r.ok) throw fail(`GitHub a répondu une erreur (${r.status}).`);
    const j = await r.json();
    let b64 = j.content;
    if (j.encoding !== 'base64') { const g = await api(`/repos/${cfg.repo}/git/blobs/${j.sha}`); if (!g.ok) throw fail(`GitHub a répondu une erreur (${g.status}).`); b64 = (await g.json()).content; } // fichier de plus de 1 Mo
    return { sha: j.sha, text: dec(b64), etag: r.headers.get('etag') };
  }
  const writeFile = (p, text, sha, message) => api(url(p), { method: 'PUT', body: JSON.stringify({ message, content: enc(text), ...(sha ? { sha } : {}) }) });
  /* Suppression (sha connu : pas besoin de relire le fichier) ; 409 : une autre écriture est en cours, on réessaie */
  async function removeFile(p, message, sha = '') {
    if (!sha) sha = (await readFile(p)).sha; if (!sha) return;
    for (let i = 0; i < 4; i++) {
      const r = await api(url(p), { method: 'DELETE', body: JSON.stringify({ message, sha }) });
      if (r.ok || r.status === 404) return;
      if (r.status !== 409) throw fail(`GitHub a refusé la suppression (${r.status}).`);
      await new Promise(ok => setTimeout(ok, 800 * (i + 1)));
    }
    throw fail('Le dépôt est occupé : réessaie dans un instant.');
  }
  /* Fichiers joints présents dans le dépôt (dossier pieces/), d'après l'arbre de sa dernière version */
  async function pieces() {
    const r = await api(`/repos/${cfg.repo}/git/trees/HEAD?recursive=1`);
    if (r.status === 404 || r.status === 409) return []; // dépôt vide
    if (!r.ok) throw fail(`GitHub a répondu une erreur (${r.status}).`);
    const j = await r.json();
    if (j.truncated) throw fail('Le dépôt contient trop de fichiers pour être vérifié d’un coup.');
    return (Array.isArray(j.tree) ? j.tree : []).filter(x => x && x.type === 'blob' && /^pieces\/[\w-]+\/[\w.-]+$/.test(x.path || '') && !x.path.includes('..')).map(x => ({ p: x.path, sha: String(x.sha || ''), size: +x.size || 0 }));
  }

  const RAW = { headers: { Accept: 'application/vnd.github.raw+json' } };
  async function readRaw(p, ref = '') {
    const r = await api(url(p) + (ref ? '?ref=' + ref : ''), RAW);
    if (r.status === 404) throw fail('Ce fichier n’est plus dans le dépôt.');
    if (!r.ok) throw fail(`GitHub a répondu une erreur (${r.status}).`);
    return r;
  }
  /* Envoi d'un fichier joint ; 409 : une autre écriture est en cours dans le dépôt, on réessaie */
  async function writeBytes(p, bytes, message) {
    let t = ''; for (let i = 0; i < bytes.length; i += 8192) t += String.fromCharCode(...bytes.subarray(i, i + 8192));
    const body = JSON.stringify({ message, content: btoa(t) });
    for (let i = 0; i < 4; i++) {
      const r = await api(url(p), { method: 'PUT', body });
      if (r.ok) return;
      if (r.status !== 409) throw fail(`GitHub a refusé le fichier (${r.status}).`);
      await new Promise(ok => setTimeout(ok, 800 * (i + 1)));
    }
    throw fail('Le dépôt est occupé : réessaie dans un instant.');
  }
  /* Versions gardées par le dépôt : la dernière de chaque jour, et les 5 dernières d'aujourd'hui */
  async function versions() {
    const n = {}, td = fmt(today()), out = [];
    for (let page = 1; page <= 6 && Object.keys(n).length < 30; page++) {
      const r = await api(`/repos/${cfg.repo}/commits?path=${FILE}&per_page=100&page=${page}`);
      if (!r.ok) throw fail(`GitHub a répondu une erreur (${r.status}).`);
      const list = await r.json();
      for (const c of list) {
        const at = Date.parse(c.commit.committer.date), day = fmt(new Date(at));
        n[day] = (n[day] || 0) + 1;
        if (n[day] <= (day === td ? 5 : 1)) out.push({ name: c.sha, day, at, who: String(c.commit.message).replace(/^Hub : /, '').slice(0, 40), file: { text: async () => (await readRaw(FILE, c.sha)).text() } });
      }
      if (list.length < 100) break;
    }
    return out;
  }

  /* ---------- Contenu échangé ---------- */
  const shared = st => Object.fromEntries(Object.entries(st || {}).filter(([k]) => !LOCAL.includes(k)));
  const doc = () => JSON.parse(JSON.stringify({ items: state.items, settings: shared(state.settings), life: state.life, odo: state.odo, questionnaire: Q.answers() }));
  /* Le contenu reçu passe par la même normalisation que celui d'ici : deux versions du hub ne se renvoient pas la balle */
  function norm3(d) {
    const p = d && parseState(d); if (!p) return null;
    return JSON.parse(JSON.stringify({ items: p.items, settings: shared(p.settings), life: p.life, odo: p.odo, questionnaire: d.questionnaire || {} }));
  }
  const isEmpty = d => !d.items.length && !['people', 'outings', 'ideas', 'projects', 'salons', 'notes', 'shopping', 'mkTodo', 'mkIdeas', 'diet', 'poids'].some(k => d.life[k].length);
  function apply(next) {
    applying = true;
    try {
      const fresh = parseState({ ...next, settings: { ...state.settings, ...next.settings }, savedAt: state.savedAt }), y = fEl('main').scrollTop;
      if (!fresh) return;
      adopt(fresh);
      if (next.questionnaire && next.questionnaire.p) Q.restore(next.questionnaire);
      rollAuto(); LIFE.roll(); save(); renderAll(); fEl('main').scrollTop = y;
    } finally { applying = false; }
  }
  async function push(d, sha) {
    const body = { app: 'life-home-hub', version: SCHEMA, savedAt: cfg.editedAt || state.savedAt || Date.now(), device: cfg.name, urgentDays: state.settings.urgentDays, agenda: agendaOf(), daily: dailyOf(), ...d };
    return writeFile(FILE, JSON.stringify(body, null, 1), sha, `Hub : ${cfg.name || 'appareil'}`);
  }
  /* Application laissée ouverte sur une ancienne version du hub : elle se recharge seule (un essai par quart d'heure, ou à la demande) */
  const MAJ = 'lifehomehub.maj';
  async function upgrade(need) {
    if (busy()) return schedule(5000);
    try {
      if (Date.now() - (+sessionStorage.getItem(MAJ) || 0) < 9e5) return;
      sessionStorage.setItem(MAJ, Date.now());
      // en ligne, on attend d'avoir vraiment reçu la nouvelle version : sinon le rechargement rendrait l'ancienne, gardée sur l'appareil
      for (let i = 0; location.protocol !== 'file:'; i++) {
        const t = await fetch('life-home-hub.html', { cache: 'no-store' }).then(r => r.text()).catch(() => ''), m = /SCHEMA = (\d+)/.exec(t);
        if (m && +m[1] >= need) break;
        if (i === 4) return;
        await new Promise(ok => setTimeout(ok, 3000));
      }
      if (busy()) { sessionStorage.removeItem(MAJ); return schedule(5000); }
      location.reload();
    } catch (e) { /* pas de mise à jour automatique : le message dit quoi faire */ }
  }
  /* Un passage complet : lire, fusionner, appliquer ici, renvoyer si besoin */
  async function pass() {
    for (let i = 0; i < 4; i++) {
      const f = await readFile(FILE, remote && remote.etag);
      if (!f.same) {
        let raw = null;
        if (f.text) { try { raw = JSON.parse(f.text); } catch (e) { throw fail('Le fichier du dépôt est illisible : restaure une version précédente sur GitHub.', true); } }
        if (raw && +raw.version > SCHEMA) throw Object.assign(fail('Un autre appareil utilise une version plus récente du hub. Mise à jour en cours : si rien ne change, ferme complètement l’application, puis rouvre-la.'), { need: +raw.version });
        remote = { sha: f.sha, etag: f.etag, doc: norm3(raw), at: (raw && +raw.savedAt) || 0 };
        if (f.text && !remote.doc) throw fail('Le fichier du dépôt n’est pas une sauvegarde du hub.', true);
      }
      const mine = doc(), base = read(BASE);
      if (remote.doc) {
        const clash = { n: 0 };
        let next;
        if (base) next = merge3(base, mine, remote.doc, (cfg.editedAt || 0) >= remote.at, clash);
        else if (isEmpty(mine)) next = { ...remote.doc, questionnaire: remote.doc.questionnaire };
        else { next = merge3(undefined, mine, remote.doc, false, clash); clash.n = 1; } // premier lien d'un appareil déjà rempli : on réunit les deux
        if (!sameData(next, mine)) {
          if (busy()) { schedule(5000); return false; }
          if (clash.n) keepBackup('avant la synchronisation');
          apply(next);
        }
      }
      const cur = doc();
      if (remote.doc && sameData(cur, remote.doc)) { keepBase(cur); return true; }
      const r = await push(cur, remote.sha);
      if (r.ok) { const j = await r.json(); remote = { sha: j.content.sha, etag: null, doc: cur, at: cfg.editedAt || 0 }; keepBase(cur); return true; }
      remote = null;
      if (r.status === 409 || r.status === 422) continue; // l'autre appareil vient d'écrire : on relit
      throw fail(`GitHub a refusé l’enregistrement (${r.status}).`);
    }
    throw fail('L’autre appareil écrit en même temps : nouvel essai bientôt.');
  }
  const keepBase = d => { try { localStorage.setItem(BASE, JSON.stringify(d)); } catch (e) {} };
  async function run() {
    clearTimeout(timer); timer = null;
    if (!cfg || cfg.stopped) return false;
    if (running) { again = true; return false; }
    running = true; set('sync');
    try {
      if (await pass()) { keepCfg({ at: Date.now() }); set('ok'); return true; }
      set('idle'); return false;
    } catch (e) {
      if (!('offline' in e) && !('stop' in e)) console.warn('Synchronisation', e);
      if (e.stop) keepCfg({ stopped: true });
      if (e.need) upgrade(e.need);
      set(e.offline ? 'offline' : 'error', e.message || String(e));
      return false;
    } finally {
      running = false;
      if (again) { again = false; schedule(500); }
    }
  }
  function schedule(delay = 4000) { if (!cfg || cfg.stopped) return; clearTimeout(timer); timer = setTimeout(run, delay); }
  function changed() { if (!cfg || applying) return; keepCfg({ editedAt: Date.now() }); schedule(); }
  const flush = () => { if (timer) run(); };
  function init(lost) {
    if (lost) try { localStorage.removeItem(BASE); } catch (e) {} // données locales perdues : ne jamais les prendre pour des suppressions
    button();
    document.addEventListener('input', () => { typed = Date.now(); }, true);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') run(); });
    window.addEventListener('online', run);
    setInterval(() => { if (document.visibilityState === 'visible') run(); }, 60000);
    if (cfg) run();
  }
  const guess = () => { const u = navigator.userAgent || ''; return /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Téléphone' : 'PC'; };
  async function connect(token) {
    token = String(token || '').trim();
    if (!/^(github_pat_|ghp_)\w{20,}$/.test(token)) return toast('Clé non reconnue', 'Colle la clé entière : elle commence par « github_pat_ ».', null, 'warn');
    set('sync');
    try {
      const u = await api('/user', { token }); if (!u.ok) throw fail(`GitHub a répondu une erreur (${u.status}).`);
      const repo = `${(await u.json()).login}/${REPO}`, r = await api('/repos/' + repo, { token });
      if (!r.ok) throw fail(`La clé ne donne pas accès au dépôt ${REPO} : coche-le dans « Only select repositories ».`);
      if (!(await r.json()).private) throw fail(`Le dépôt ${REPO} est public : le hub refuse d’y envoyer tes données.`);
      typed = 0; // la saisie de la clé ne doit pas retarder le premier passage
      const old = cfg && cfg.repo === repo ? cfg : null;
      if (!old) try { localStorage.removeItem(BASE); } catch (e) {}
      cfg = null; remote = null;
      keepCfg({ ...(old || {}), token, repo, name: (old && old.name) || guess(), device: (old && old.device) || uid(), editedAt: (old && old.editedAt) || state.savedAt || 0, since: Date.now(), stopped: false });
    } catch (e) { set(cfg ? 'error' : 'off', e.message); toast('Connexion impossible', e.message, null, 'danger'); if (ui.view === 'settings') renderView(); return; }
    if (await run()) toast('Synchronisation active', 'Tes appareils connectés partagent maintenant les mêmes données.');
    else if (error) toast('Synchronisation à vérifier', error, null, 'warn');
    if (ui.view === 'settings') renderView();
  }
  async function disconnect() {
    if (!(await askConfirm({ title: 'Déconnecter cet appareil ?', text: 'Les données restent ici et dans ton dépôt, mais cet appareil ne recevra plus les changements des autres. Sa clé sera oubliée.', ok: 'Déconnecter' }))) return;
    await PUSH.disable(true).catch(() => {});
    clearTimeout(timer); timer = null; cfg = null; remote = null;
    try { localStorage.removeItem(KEY); localStorage.removeItem(BASE); } catch (e) {}
    status = 'x'; set('off'); if (ui.view === 'settings') renderView();
  }
  async function now() {
    if (!cfg) return nav('settings');
    if (cfg.stopped) return nav('settings');
    typed = 0;
    try { sessionStorage.removeItem(MAJ); } catch (e) {}
    if (await run()) toast('Synchronisé', 'Cet appareil est à jour.'); else if (error) toast('Synchronisation impossible', error, null, 'warn');
  }
  const when = () => (cfg && cfg.at ? dfStamp.format(cfg.at) : 'jamais');
  function button() {
    const b = fEl('sync-btn'); if (!b || !b.classList) return;
    b.classList.toggle('hidden', !cfg); if (!cfg) return;
    const [icon, cls, label] = { sync: ['refresh-cw', 'animate-spin', 'Synchronisation en cours'], ok: ['cloud', 'text-emerald-500', `Synchronisé (${when()})`], idle: ['cloud', '', 'Synchroniser'], offline: ['cloud-off', '', 'Hors ligne : les changements partiront au retour d’internet'], error: ['cloud-alert', 'text-red-500', error] }[status] || ['cloud', '', 'Synchroniser'];
    b.innerHTML = `<i data-lucide="${icon}" class="h-[18px] w-[18px] ${cls}"></i>`; b.title = label; b.setAttribute('aria-label', label); icons();
  }
  function block() {
    const b = (action, icon, label, cls = 'btn-soft') => `<button type="button" class="btn ${cls} px-3 py-1.5 text-xs" data-action="${action}"><i data-lucide="${icon}" class="h-3.5 w-3.5"></i>${label}</button>`;
    const bad = renew();
    const form = `<ol class="mt-4 space-y-3 text-sm">
        <li class="flex gap-3"><span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-500/15 text-xs font-bold text-indigo-600 dark:text-indigo-300">1</span><span><a class="font-semibold text-indigo-600 underline dark:text-indigo-300" href="https://github.com/settings/personal-access-tokens/new?name=Home+Hub+${encodeURIComponent(guess())}&description=Synchronisation+du+hub&expires_in=366&contents=write" target="_blank" rel="noopener noreferrer">Ouvre la page des clés GitHub</a> (déjà préremplie).</span></li>
        <li class="flex gap-3"><span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-500/15 text-xs font-bold text-indigo-600 dark:text-indigo-300">2</span><span>Dans « Repository access », choisis <b>Only select repositories</b> puis <b>${REPO}</b>. Tout en bas : <b>Generate token</b>, puis copie la clé.</span></li>
        <li class="flex gap-3"><span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-500/15 text-xs font-bold text-indigo-600 dark:text-indigo-300">3</span><form id="sync-form" class="min-w-0 flex-1" novalidate><label class="font-semibold" for="sync-key">Colle-la ici</label><span class="mt-2 flex flex-wrap gap-2"><input id="sync-key" type="password" class="input min-w-0 flex-1 basis-48" placeholder="github_pat_…" autocomplete="off" autocapitalize="off" spellcheck="false" /><button type="submit" class="btn btn-primary"><i data-lucide="link" class="h-4 w-4"></i>Connecter</button></span></form></li>
      </ol>`;
    if (!cfg) return `<p class="text-sm muted">Retrouve le même hub sur ton téléphone et ton PC. Les données passent par ton dépôt GitHub privé ; une clé par appareil, à coller une seule fois.</p>${error ? `<p class="mt-3 rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-400">${esc(error)}</p>` : ''}${form}`;
    const V = { ok: ['cloud', 'text-emerald-600 dark:text-emerald-400', 'Synchronisation active'], sync: ['refresh-cw', 'text-indigo-500', 'Synchronisation en cours…'], idle: ['cloud', 'muted', 'Synchronisation active'], offline: ['cloud-off', 'text-amber-600 dark:text-amber-300', 'Hors ligne'], error: ['cloud-alert', 'text-red-600 dark:text-red-400', 'Synchronisation impossible'] }[status] || ['cloud', 'muted', 'Synchronisation'];
    const sub = status === 'error' ? esc(error) : status === 'offline' ? 'Tu peux continuer : les changements partiront au retour d’internet.' : `Dernier passage : ${when()} · cet appareil : ${esc(cfg.name || '')}${cfg.since ? ` · clé à renouveler vers le ${fmtDate(fmt(new Date(cfg.since + 355 * 864e5)))}` : ''}`;
    return `<div class="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/80 p-4 dark:border-white/[0.07]"><i data-lucide="${V[0]}" class="h-5 w-5 shrink-0 ${V[1]}"></i><div class="min-w-[12rem] flex-1"><p class="text-sm font-semibold">${V[2]}</p><p class="mt-0.5 text-xs muted">${sub}</p></div><div class="flex flex-wrap gap-2">${cfg.stopped ? '' : b('sync-now', 'refresh-cw', 'Synchroniser') + b('sync-versions', 'history', 'Versions précédentes') + b('files-sweep', 'paperclip', 'Ménage des pièces jointes')}${b('sync-off', 'unlink', 'Déconnecter')}</div></div>${bad ? form : ''}`;
  }
  /* À l'accueil : synchronisation arrêtée, ou clé bientôt périmée (GitHub la limite à un an) */
  function banner() {
    const left = cfg && cfg.since ? Math.ceil((cfg.since + 366 * 864e5 - Date.now()) / 864e5) : 999, bad = cfg && cfg.stopped;
    if (!bad && left > 21) return '';
    const sub = bad ? esc(error || 'Les changements faits ici ne partent plus vers tes autres appareils.') : 'Crée une nouvelle clé GitHub et colle-la ici : rien ne sera perdu.';
    return `<section class="card mb-6 flex flex-col gap-4 ${bad ? 'border-red-500/30 bg-red-500/[0.06]' : 'border-amber-500/30 bg-amber-500/[0.06]'} p-5 sm:flex-row sm:items-center"><span class="grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${TONES[bad ? 'red' : 'amber']}"><i data-lucide="${bad ? 'cloud-alert' : 'key-round'}" class="h-5 w-5"></i></span><div class="min-w-0 flex-1"><h2 class="font-bold">${bad ? 'Synchronisation arrêtée' : `Ta clé de synchronisation expire ${left > 0 ? `dans ${left} jour${pl(left)}` : 'aujourd’hui'}`}</h2><p class="text-sm muted">${sub}</p></div><button type="button" class="btn btn-primary shrink-0" data-action="nav" data-view="settings">${bad ? 'Réparer' : 'Renouveler'}</button></section>`;
  }
  /* Nouvelle clé sur un appareil déjà connecté */
  const renew = () => cfg && (cfg.stopped || (cfg.since && Date.now() > cfg.since + 345 * 864e5));
  document.addEventListener('submit', e => { if (e.target && e.target.id === 'sync-form') { e.preventDefault(); connect(fEl('sync-key').value); } });
  return { init, run, changed, flush, connect, disconnect, now, block, banner, readFile, writeFile, removeFile, pieces, readRaw, writeBytes, versions, busy, on: () => !!cfg, info: () => cfg || {}, status: () => status, error: () => error, doc };
})();

/* ============================================================
   Pièces jointes
   Factures, certificats, photos : envoyés dans le dépôt de données (dossier pieces/), lus à la demande.
   ============================================================ */
const FILES = (() => {
  const MAX = 15 * 1024 * 1024, TYPES = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif' };
  // tout autre type est seulement téléchargeable : jamais ouvert comme une page, il pourrait lire les données du hub
  const typeOf = n => TYPES[(n.split('.').pop() || '').toLowerCase()] || 'application/octet-stream';
  const isImg = n => typeOf(n).startsWith('image/');
  const size = n => (n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' Mo' : Math.max(1, Math.round(n / 1024)) + ' Ko');
  const safe = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/\.{2,}/g, '.').replace(/^[-.]+/, '').slice(-60) || 'fichier';
  function list(it) {
    const rows = it.files.map(f => `<li class="flex items-center gap-1 rounded-xl border border-slate-200/80 pl-3 dark:border-white/[0.07]"><button type="button" class="flex min-w-0 flex-1 items-center gap-2.5 py-2.5 text-left text-sm font-medium" data-action="file-open" data-id="${it.id}" data-file="${esc(f.id)}"><i data-lucide="${isImg(f.name) ? 'image' : 'file-text'}" class="h-4 w-4 shrink-0 muted"></i><span class="truncate">${esc(f.name)}</span><span class="shrink-0 text-xs font-normal muted">${size(f.size)}</span></button><button type="button" class="icon-btn h-9 w-9 text-slate-400 hover:text-red-500" data-action="file-del" data-id="${it.id}" data-file="${esc(f.id)}" aria-label="Supprimer ${esc(f.name)}"><i data-lucide="trash-2" class="h-3.5 w-3.5"></i></button></li>`).join('');
    const add = !SYNC.on() ? '<p class="text-xs muted">Factures, certificats, photos : disponible une fois la synchronisation activée (Paramètres).</p>'
      : it.files.length >= 20 ? '' : `<label class="btn btn-soft relative cursor-pointer px-3 py-2 text-xs"><i data-lucide="paperclip" class="h-3.5 w-3.5"></i><span>Ajouter une photo ou un fichier</span><input type="file" class="sr-only" multiple accept="image/*,application/pdf" data-files="${it.id}" /></label>`;
    return `${rows ? `<ul class="mb-2 space-y-1.5">${rows}</ul>` : ''}${add}`;
  }
  const refresh = it => { const el = fEl('f-files'); if (el && formCtx && formCtx.id === it.id) { el.innerHTML = list(it); icons(); } };
  /* Une photo de téléphone est réduite (2 000 px, JPEG) : lisible, et dix fois plus légère */
  async function shrink(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 400 * 1024) return file;
    try {
      const b = await createImageBitmap(file), k = Math.min(1, 2000 / Math.max(b.width, b.height)), c = document.createElement('canvas');
      c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height);
      const out = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.85));
      return out && out.size < file.size ? new File([out], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file;
    } catch (e) { return file; }
  }
  async function add(id, picked) {
    const list = [...picked].slice(0, 20); let done = 0;
    for (const raw of list) {
      const it = getItem(id); if (!it || it.files.length >= 20) break;
      const el = fEl('f-files'), lab = el && el.querySelector('label span'); if (lab) lab.textContent = `Envoi de « ${raw.name.slice(0, 30)} »…`;
      try {
        const f = await shrink(raw);
        if (f.size > MAX) throw new Error(`« ${raw.name} » dépasse 15 Mo.`);
        const fid = uid(), p = `pieces/${safe(it.id)}/${safe(fid)}-${safe(f.name)}`;
        await SYNC.writeBytes(p, new Uint8Array(await f.arrayBuffer()), 'Pièce jointe');
        const cur = getItem(id); if (!cur) return;
        cur.files = normFiles([...cur.files, { id: fid, name: f.name, size: f.size, d: fmt(today()), p }]);
        save(); done++; refresh(cur);
      } catch (e) { toast('Envoi impossible', e.message || String(e), null, 'danger'); break; }
    }
    const it = getItem(id); if (it) refresh(it);
    if (done) toast(done > 1 ? `${done} fichiers joints` : 'Fichier joint', it ? it.title : '');
  }
  let url = '';
  function close() { const v = fEl('viewer-root'); if (v) v.remove(); if (url) { const u = url; url = ''; setTimeout(() => URL.revokeObjectURL(u), 60000); } }
  async function open(id, fid) {
    const it = getItem(id), f = it && it.files.find(x => x.id === fid); if (!f) return;
    close();
    const v = document.createElement('div');
    v.id = 'viewer-root'; v.className = 'fixed inset-0 z-[90] flex flex-col bg-slate-950/95 text-white'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-label', f.name);
    v.innerHTML = `<div class="flex items-center gap-2 px-4 py-3" style="padding-top:max(.75rem,env(safe-area-inset-top))"><span class="min-w-0 flex-1 truncate text-sm font-semibold">${esc(f.name)}</span><span id="viewer-tools" class="flex gap-2"></span><button type="button" class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10" data-action="file-close" aria-label="Fermer"><i data-lucide="x" class="h-5 w-5"></i></button></div><div id="viewer-body" class="grid min-h-0 flex-1 place-items-center overflow-auto p-4"><p class="text-sm text-slate-300">Chargement…</p></div>`;
    document.body.appendChild(v); icons();
    try {
      const b = await (await SYNC.readRaw(f.p)).arrayBuffer();
      if (!v.isConnected) return;
      url = URL.createObjectURL(new Blob([b], { type: typeOf(f.name) }));
      const btn = 'grid h-10 w-10 place-items-center rounded-xl bg-white/10', view = typeOf(f.name) !== 'application/octet-stream';
      fEl('viewer-tools').innerHTML = `${view ? `<a class="${btn}" href="${url}" target="_blank" rel="noopener" aria-label="Ouvrir dans un onglet"><i data-lucide="external-link" class="h-5 w-5"></i></a>` : ''}<a class="${btn}" href="${url}" download="${esc(f.name)}" aria-label="Télécharger"><i data-lucide="download" class="h-5 w-5"></i></a>`;
      fEl('viewer-body').innerHTML = isImg(f.name) ? `<img src="${url}" alt="${esc(f.name)}" class="max-h-full max-w-full rounded-xl object-contain" />` : `<a class="btn btn-primary" href="${url}" ${view ? 'target="_blank" rel="noopener"' : `download="${esc(f.name)}"`}>${view ? 'Ouvrir le document' : 'Télécharger le fichier'}</a>`;
      icons();
    } catch (e) { const body = fEl('viewer-body'); if (body) body.innerHTML = `<p class="text-sm text-slate-300">${esc(e.message || String(e))}</p>`; }
  }
  async function remove(id, fid) {
    const it = getItem(id), f = it && it.files.find(x => x.id === fid); if (!f) return;
    if (!(await askConfirm({ title: 'Supprimer ce fichier ?', text: `« ${esc(f.name)} » sera retiré de la fiche et de ton dépôt.`, ok: 'Supprimer', danger: true }))) return;
    try { if (SYNC.on()) await SYNC.removeFile(f.p, 'Pièce jointe retirée'); } catch (e) { return toast('Suppression impossible', e.message, null, 'danger'); }
    const cur = getItem(id); if (!cur) return;
    cur.files = cur.files.filter(x => x.id !== fid); save(); refresh(cur);
  }
  /* Ménage : les fichiers du dépôt rattachés à aucune fiche (fiche supprimée ailleurs, envoi interrompu) */
  const orphansOf = (all, items) => { const used = new Set(items.flatMap(i => i.files.map(f => f.p))); return all.filter(x => !used.has(x.p)); };
  const shortName = p => p.split('/').pop().replace(/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}-/i, '');
  async function sweep() {
    if (!SYNC.on()) return;
    let list;
    try {
      if (!(await SYNC.run())) throw new Error(SYNC.error() || 'La synchronisation n’a pas pu se faire.'); // d'abord les fiches à jour : un fichier tout juste joint ailleurs reste rattaché
      list = orphansOf(await SYNC.pieces(), state.items);
    } catch (e) { return toast('Vérification impossible', e.message || String(e), null, 'warn'); }
    if (!list.length) return toast('Rien à ranger', 'Chaque fichier du dépôt est rattaché à une fiche.');
    const names = list.slice(0, 5).map(x => `« ${esc(shortName(x.p))} »`).join(', ') + (list.length > 5 ? ` et ${list.length - 5} autre${pl(list.length - 5)}` : '');
    if (!(await askConfirm({ title: `Supprimer ${list.length} fichier${pl(list.length)} sans fiche ?`, text: `${names} (${size(sum(list.map(x => x.size)))}) ${list.length > 1 ? 'ne sont rattachés à aucune fiche. Ils seront retirés' : 'n’est rattaché à aucune fiche. Il sera retiré'} de ton dépôt.`, ok: 'Supprimer', danger: true }))) return;
    let done = 0;
    for (const x of list) { try { await SYNC.removeFile(x.p, 'Ménage des pièces jointes', x.sha); done++; } catch (e) { toast('Suppression interrompue', e.message || String(e), null, 'danger'); break; } }
    if (done) toast('Ménage fait', `${done} fichier${pl(done)} retiré${pl(done)} du dépôt.`);
    return done;
  }
  document.addEventListener('change', e => { const t = e.target; if (t && t.dataset && t.dataset.files && t.files.length) add(t.dataset.files, t.files); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && fEl('viewer-root')) { e.stopImmediatePropagation(); close(); } }, true);
  return { list, add, open, close, remove, safe, typeOf, orphansOf, shortName, sweep };
})();

/* ============================================================
   Notification du matin, application fermée
   Le dépôt de données contient une tâche GitHub qui envoie chaque matin ce qui attend (push/notifier.mjs).
   L'appareil y dépose son adresse de notification ; son contenu est chiffré jusqu'à lui.
   ============================================================ */
const PUSH = (() => {
  const FLAG = 'lifehomehub.push.v1';
  const on = () => { try { return localStorage.getItem(FLAG) === '1'; } catch (e) { return false; } };
  const flag = v => { try { if (v) localStorage.setItem(FLAG, '1'); else localStorage.removeItem(FLAG); } catch (e) {} };
  const able = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && location.protocol === 'https:';
  const bytes = t => Uint8Array.from(atob(t.trim().replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const file = () => `push/appareils/${SYNC.info().device}.json`;
  let working = false;
  async function enable() {
    if (working || !able() || !SYNC.on()) return;
    working = true;
    try {
      if ((await Notification.requestPermission()) !== 'granted') { toast('Notifications bloquées', 'Autorise-les dans les réglages du téléphone pour Home Hub, puis réessaie.', null, 'warn'); return; }
      const key = await SYNC.readFile('push/cle-publique.txt');
      if (!key.text) throw new Error('Le dépôt de données n’est pas encore prêt pour les notifications.');
      const reg = await navigator.serviceWorker.ready;
      const old = await reg.pushManager.getSubscription(); if (old) await old.unsubscribe();
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key.text) });
      const f = await SYNC.readFile(file()), r = await SYNC.writeFile(file(), JSON.stringify({ nom: SYNC.info().name, depuis: fmt(today()), abonnement: sub.toJSON() }, null, 1), f.sha, 'Notifications : ' + SYNC.info().name);
      if (!r.ok) throw new Error(`GitHub a répondu une erreur (${r.status}).`);
      flag(true);
      toast('Notification du matin activée', 'Un message de bienvenue arrive dans une minute ou deux.');
    } catch (e) { toast('Activation impossible', e.message || String(e), null, 'danger'); }
    finally { working = false; if (ui.view === 'settings') renderView(); }
  }
  async function disable(quiet = false) {
    if (!on() && quiet) return;
    try {
      const reg = 'serviceWorker' in navigator && await navigator.serviceWorker.getRegistration(), sub = reg && reg.pushManager && await reg.pushManager.getSubscription();
      if (sub) await sub.unsubscribe();
      if (SYNC.on()) await SYNC.removeFile(file(), 'Notifications arrêtées : ' + SYNC.info().name);
    } catch (e) { /* l'envoi suivant échouera et l'adresse sera retirée du dépôt */ }
    flag(false);
    if (!quiet) { toast('Notification du matin désactivée', '', null, 'info'); renderView(); }
  }
  function row(make, b) {
    if (on()) return make('bell-ring', 'text-emerald-600 dark:text-emerald-400', 'Notification du matin activée', 'Vers 7 h 30, même hub fermé, quand quelque chose t’attend : retards, échéances du jour et du lendemain, anniversaires, contrats à résilier.', b('push-off', 'bell-off', 'Désactiver'));
    const why = location.protocol !== 'https:' ? 'À activer depuis l’application en ligne (téléphone ou PC), pas depuis le fichier ouvert en double-clic.'
      : !able() ? (/iPhone|iPad/.test(navigator.userAgent) ? 'Sur iPhone : bouton Partager › « Sur l’écran d’accueil », puis ouvre le hub depuis son icône (iOS 16.4 ou plus).' : 'Ce navigateur ne sait pas recevoir de notifications hub fermé.')
      : !SYNC.on() ? 'Active d’abord la synchronisation, juste au-dessus.' : '';
    return make('sunrise', why ? 'muted' : 'text-indigo-500', 'Notification du matin, hub fermé', why || 'Vers 7 h 30, un résumé de ce qui t’attend arrive sur cet appareil, même si le hub est fermé.', why ? '' : b('push-on', 'bell-ring', 'Activer', 'btn-primary'));
  }
  return { enable, disable, on, row };
})();
