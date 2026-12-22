/* Life & Home Hub : Actions, Notifications & confirmation, Nouvelle version, Évènements. Chargé par life-home-hub.html, dans l'ordre des fichiers js/. */
'use strict';

/* ============================================================
   Actions
   ============================================================ */
/* Marque un élément comme fait. o.date : jour réel (aujourd'hui par défaut), o.value : relevé du compteur,
   o.km : kilométrage du véhicule.
   Échéance fixe (« due ») : la date avance d'une période, autant de fois que nécessaire pour passer
   aujourd'hui. Depuis la dernière fois (« done ») : une période après le jour réel, quitte à rester en retard. */
function applyDone(it, o = {}) {
  const T = today(), ts = ISO.test(o.date || '') && parse(o.date) <= T ? o.date : fmt(T);
  const once = it.cat === 'garantie' || it.freq.unit === 'once';
  const h = normHist({ date: ts, value: o.value, km: o.km });
  it.verify = false;
  if (!it.lastDone || ts >= it.lastDone) it.lastDone = ts;
  if (it.cat !== 'garantie') it.history = [h, ...it.history].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);
  if (once) { it.archived = true; return it; }
  if (it.anchor === 'due') {
    let next = addPeriod(parse(it.shiftedFrom || it.nextDate), it.freq.n, it.freq.unit), g = 0;
    while (next <= T && g++ < 3000) next = addPeriod(next, it.freq.n, it.freq.unit);
    it.nextDate = fmt(next);
  } else it.nextDate = fmt(addPeriod(parse(it.lastDone), it.freq.n, it.freq.unit));
  it.shiftedFrom = null;
  if (it.anchor !== 'due') it.time = ''; // l'heure de ce rendez-vous-là ne vaut pas pour le suivant
  return it;
}
/* Repousse l'échéance (depuis aujourd'hui si elle est déjà passée), sans rien noter dans l'historique.
   À date fixe (« due »), la date d'origine est gardée dans shiftedFrom : « Fait » repartira d'elle,
   pour que le report ne décale pas le rythme. */
function applyPostpone(it, n, unit) {
  const base = parse(it.nextDate), T = today();
  return applyMove(it, fmt(addPeriod(base < T ? T : base, n, unit)));
}
/* Déplace l'échéance au jour choisi ; revenir à la date d'origine efface le report. */
function applyMove(it, date) {
  if (it.anchor === 'due' && it.freq.unit !== 'once' && !it.shiftedFrom) it.shiftedFrom = it.nextDate;
  it.nextDate = date;
  if (it.shiftedFrom === date) it.shiftedFrom = null;
  return it;
}
function markDone(id, o = {}) {
  const it = getItem(id); if (!it) return;
  const before = structuredClone(it), odoBefore = structuredClone(state.odo);
  applyDone(it, o);
  if (o.km && it.asset) { const cur = odoOf(it.asset); if (!state.odo[it.asset] || +o.km >= (+state.odo[it.asset].km || 0)) state.odo[it.asset] = { ...state.odo[it.asset], km: Math.max(+o.km, cur ? cur.km : 0), date: it.lastDone }; }
  save(); renderAll();
  const sub = it.archived ? (it.cat === 'garantie' ? 'Garantie archivée (visible dans le filtre « Fait »).' : 'Élément ponctuel archivé.') : `Prochaine échéance : ${fmtDate(it.nextDate)} (${relLabel(it).toLowerCase()})`;
  toast(`« ${it.title} » ${it.cat === 'garantie' ? 'archivée' : 'marqué comme fait'}`, sub, () => {
    const i = state.items.findIndex(x => x.id === id);
    if (i >= 0) { state.items[i] = before; state.odo = odoBefore; save(); renderAll(); }
  });
}
async function deleteItem(id) {
  const it = getItem(id); if (!it) return;
  const ok = await askConfirm({ title: 'Supprimer cet élément ?', text: `« ${esc(it.title)} » et son historique seront supprimés. Tu pourras annuler juste après.`, ok: 'Supprimer', danger: true });
  if (!ok) return;
  const i = state.items.indexOf(it);
  state.items.splice(i, 1); save(); closeModal(); renderAll();
  toast('Élément supprimé', it.title, () => { state.items.splice(Math.min(i, state.items.length), 0, it); save(); renderAll(); }, 'danger');
}
function reactivate(id) {
  const it = getItem(id); if (!it) return;
  it.archived = false; save(); closeModal(); renderAll();
  toast('Élément réactivé', `${it.title} · ${fmtDate(it.nextDate)}`);
}
function download(name, content, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
}
function exportJSON() {
  download(`life-home-hub-${fmt(today())}.json`, JSON.stringify(exportData(), null, 2), 'application/json');
  state.settings.lastExport = Date.now(); state.settings.exportSnooze = 0; save();
  if (ui.view === 'semaine' || ui.view === 'bilan' || ui.view === 'settings') renderView();
  toast('Sauvegarde exportée', 'Garde ce fichier .json en lieu sûr.');
}
function exportICS() {
  const items = state.items.filter(i => !i.archived && statusOf(i) !== 'expired' && isReminder(i));
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const e = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Life & Home Hub//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Life & Home Hub'];
  for (const it of items) {
    const d = parse(it.nextDate);
    L.push('BEGIN:VEVENT', `UID:${it.id}@life-home-hub`, `DTSTAMP:${stamp}`, ...(it.time ? [`DTSTART:${it.nextDate.replace(/-/g, '')}T${it.time.replace(':', '')}00`, 'DURATION:PT1H'] : [`DTSTART;VALUE=DATE:${it.nextDate.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${fmt(addDays(d, 1)).replace(/-/g, '')}`]), `SUMMARY:${e(it.title)}`,
      `DESCRIPTION:${e([CATS[it.cat].label, freqLabel(it.freq), it.cost ? 'Prix : ' + costText(it) : '', it.notes].filter(Boolean).join(' — '))}`, `CATEGORIES:${e(CATS[it.cat].label)}`);
    if (it.freq.unit !== 'once') L.push(`RRULE:FREQ=${{ day: 'DAILY', week: 'WEEKLY', month: 'MONTHLY', year: 'YEARLY' }[it.freq.unit]};INTERVAL=${it.freq.n}`);
    if (it.time) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${e(it.title)}`, 'TRIGGER:-PT1H', 'END:VALARM');
    L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${e(it.title)}`, 'TRIGGER:-P7D', 'END:VALARM', 'END:VEVENT');
  }
  const cancels = cancelWatch();
  for (const { it, ci } of cancels) L.push('BEGIN:VEVENT', `UID:${it.id}-resiliation@life-home-hub`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${ci.by.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${fmt(addDays(parse(ci.by), 1)).replace(/-/g, '')}`, `SUMMARY:${e('Dernier jour pour résilier : ' + it.title)}`,
    `DESCRIPTION:${e([CATS[it.cat].label, `Terme visé : ${fmtDate(ci.term)}`, ci.notice ? `Préavis de ${ci.notice} mois` : '', it.contract.ref ? 'Contrat n° ' + it.contract.ref : ''].filter(Boolean).join(' — '))}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${e('Résilier ' + it.title + ' ?')}`, 'TRIGGER:-P7D', 'END:VALARM', 'END:VEVENT');
  L.push('END:VCALENDAR');
  download(`life-home-hub-${fmt(today())}.ics`, L.join('\r\n'), 'text/calendar;charset=utf-8');
  toast('Agenda exporté', `${items.length} échéance${pl(items.length)} avec rappel 7 jours avant.`);
}
/* Copies du dossier de sauvegarde : un clic passe par l'import (confirmation et copie de secours) */
let copyList = [];
async function openCopies(git = false) {
  let list;
  try { list = await (git ? SYNC.versions() : AUTOFILE.copies()); }
  catch (e) { if (git) return toast('Versions indisponibles', e.message, null, 'warn'); toast('Dossier illisible', 'Le hub n’a pas pu lire ton dossier de sauvegarde : il a peut-être été déplacé.', null, 'danger'); return; }
  if (!list) return;
  copyList = list;
  const td = fmt(today()), ko = n => (n / 1024).toFixed(1).replace('.', ',') + ' Ko';
  const rows = list.map(c => `<li class="flex items-center gap-3 rounded-2xl border border-slate-200/80 px-4 py-3 dark:border-white/[0.07]"><i data-lucide="file-json" class="h-4 w-4 shrink-0 muted"></i><span class="min-w-0 flex-1 text-sm"><span class="font-semibold">${c.day === td ? 'Aujourd’hui' : fmtDate(c.day)}</span> <span class="muted">· ${git ? `${dfStamp.format(c.at)} · ${esc(c.who)}` : `écrite le ${dfStamp.format(c.at)} · ${ko(c.size)}`}</span></span><button type="button" class="btn btn-soft px-3 py-1.5 text-xs" data-action="restore-copy" data-id="${esc(c.name)}"><i data-lucide="rotate-ccw" class="h-3.5 w-3.5"></i>Restaurer</button></li>`).join('');
  fEl('modal-root').innerHTML = `<div class="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="k-title">
    <div class="modal-backdrop absolute inset-0 bg-slate-950/60 backdrop-blur-sm" data-action="close-modal"></div>
    <div class="modal-panel relative w-full max-w-lg overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-pop sm:rounded-3xl">
      <div class="flex items-center gap-3 border-b border-slate-200/80 px-5 py-4 dark:border-white/[0.07]"><span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl ${TONES.indigo}"><i data-lucide="folder-clock" class="h-[18px] w-[18px]"></i></span><div class="min-w-0 flex-1"><h2 id="k-title" class="font-bold">${git ? 'Versions précédentes' : 'Restaurer depuis mon dossier'}</h2><p class="truncate text-xs muted">${git ? 'Gardées dans ton dépôt privé' : `« ${esc(AUTOFILE.info().name || '')} »`} · ${list.length} ${git ? 'version' : 'copie'}${pl(list.length)}</p></div><button type="button" class="icon-btn" data-action="close-modal" aria-label="Fermer"><i data-lucide="x" class="h-5 w-5"></i></button></div>
      <div class="max-h-[60vh] overflow-y-auto px-5 py-5">${rows ? `<ul class="space-y-2">${rows}</ul>` : `<p class="text-sm muted">${git ? 'Aucune version pour l’instant.' : 'Aucune copie datée dans ce dossier pour l’instant.'}</p>`}<p class="mt-4 text-xs muted">Le hub reprend tout le contenu de la copie choisie. L’état actuel est d’abord gardé en copie de secours dans ce navigateur.${git ? ' Les autres appareils suivront.' : ''}</p></div>
    </div></div>`;
  document.body.style.overflow = 'hidden';
  icons();
}
async function restoreCopy(name) {
  const c = copyList.find(x => x.name === name);
  closeModal();
  if (c) importJSON(c.file, c.day === fmt(today()) ? 'd’aujourd’hui' : `du ${fmtDate(c.day)}`);
}
async function importJSON(file, copyLabel = '') {
  try {
    const data = JSON.parse(await file.text());
    const arr = Array.isArray(data) ? data : data && data.items;
    if (!Array.isArray(arr)) throw new Error('format');
    const items = arr.map(normalize).filter(Boolean);
    if (!items.length && arr.length) throw new Error('vide');
    const hasLife = !!(data.life && typeof data.life === 'object'), hasQ = !!(data.questionnaire && data.questionnaire.p);
    const inFile = [`${items.length} échéance${pl(items.length)}`, hasLife && 'ta vie perso', hasQ && 'tes réponses au questionnaire'].filter(Boolean);
    const missing = [!hasLife && 'vie perso', !hasQ && 'questionnaire'].filter(Boolean);
    const ok = await askConfirm({ title: copyLabel ? `Restaurer la copie ${copyLabel} ?` : 'Importer cette sauvegarde ?', text: `Le fichier contient ${inFile.join(', ').replace(/, ([^,]*)$/, ' et $1')}. Tout le contenu actuel du hub sera remplacé.${missing.length ? ` <b>Absent du fichier : ${missing.join(', ')}.</b> Ces parties seront vidées.` : ''} L’état actuel est gardé en copie de secours.`, ok: copyLabel ? 'Restaurer' : 'Importer' });
    if (!ok) return;
    const bid = keepBackup('avant l’import');
    state.items = items; state.odo = normalizeOdo(data.odo);
    Q.restore(hasQ ? data.questionnaire : {});
    state.life = LIFE.normalizeLife(hasLife ? data.life : {}); LIFE.roll();
    const s = data.settings || {};
    if (s.theme === 'light' || s.theme === 'dark') state.settings.theme = s.theme;
    if (+s.urgentDays > 0 && +s.soonDays > +s.urgentDays) { state.settings.urgentDays = Math.min(364, +s.urgentDays); state.settings.soonDays = Math.min(365, +s.soonDays); }
    rollAuto(); save(); applyTheme(); renderAll();
    toast('Import réussi', `${items.length} élément${pl(items.length)} chargé${pl(items.length)}.`, bid && (() => restoreBackup(bid, false)));
  } catch (err) {
    toast('Import impossible', 'Ce fichier n’est pas une sauvegarde Life & Home Hub valide.', null, 'danger');
  }
}
/* Exemples de démonstration encore présents : « plain » = intacts, « edited » = même nom qu'un exemple
   mais prix, fréquence, rattachement ou notes changés, ou déjà validés depuis (historique plus long) :
   sans doute adaptés à la vraie situation, on les garde */
function demoSplit() {
  const all = Q.demoItems(), plain = [];
  if (all.length) {
    const ref = new Map(seed().map(i => [`${i.cat}|${i.title}`, i]));
    for (const i of all) { const s = ref.get(`${i.cat}|${i.title}`); if (s && s.cost === i.cost && s.costPeriod === i.costPeriod && s.freq.n === i.freq.n && s.freq.unit === i.freq.unit && s.asset === i.asset && s.notes === i.notes && s.km === i.km && i.history.length <= s.history.length) plain.push(i); }
  }
  return { plain, edited: all.filter(i => !plain.includes(i)) };
}
async function purgeDemo() {
  const { plain, edited } = demoSplit();
  if (!plain.length) return toast('Aucun exemple à retirer', edited.length ? 'Ceux qui restent ont été modifiés : ils sont conservés.' : '', null, 'info');
  const names = arr => arr.map(i => esc(i.title)).join(', ');
  const kept = edited.length ? ` <b>${edited.length} autre${pl(edited.length)}</b> porte${edited.length > 1 ? 'nt' : ''} le nom d’un exemple mais ${edited.length > 1 ? 'ont' : 'a'} été modifié${pl(edited.length)} (${names(edited)}) : conservé${pl(edited.length)}.` : '';
  const ok = await askConfirm({ title: `Retirer ${plain.length} exemple${pl(plain.length)} ?`, text: `Ces éléments de démonstration seront supprimés avec leur historique :<span class="my-2 block max-h-40 overflow-y-auto rounded-xl bg-slate-900/[0.04] px-3 py-2 text-xs dark:bg-white/[0.05]">${names(plain)}</span>Tes propres éléments ne sont pas touchés.${kept} L’état actuel est gardé en copie de secours.`, ok: 'Retirer', danger: true });
  if (!ok) return;
  const bid = keepBackup('avant le retrait des exemples'), gone = new Set(plain);
  state.items = state.items.filter(i => !gone.has(i)); save(); renderAll();
  toast(`${plain.length} exemple${pl(plain.length)} retiré${pl(plain.length)}`, `Il reste ${state.items.length} élément${pl(state.items.length)} dans le hub.`, bid && (() => restoreBackup(bid, false)), 'info');
}
/* Nettoyage unique, à la première ouverture : les exemples intacts des premières versions s'en vont tout seuls.
   Ils ont tous été créés au même instant : un élément isolé qui leur ressemble a été ajouté à la main, on le garde. */
function demoBatch() {
  const { plain } = demoSplit();
  return plain.filter(i => plain.filter(j => Math.abs(j.createdAt - i.createdAt) < 2000).length >= 3);
}
function cleanDemo() {
  try { if (localStorage.getItem(CLEAN_KEY)) return; localStorage.setItem(CLEAN_KEY, '1'); } catch (e) { return; }
  const items = demoBatch(), projects = LIFE.demoProjects();
  if (!items.length && !projects.length) return;
  if (!keepBackup('avant le retrait des exemples')) { try { localStorage.removeItem(CLEAN_KEY); } catch (e) {} return; } // pas de copie de secours : on ne touche à rien
  const gone = new Set(items), goneP = new Set(projects);
  state.items = state.items.filter(i => !gone.has(i));
  state.life.projects = state.life.projects.filter(p => !goneP.has(p));
  save(); renderAll();
  const names = [...items, ...projects].map(x => esc(x.title)).join(', '), n = items.length + projects.length, left = demoSplit().edited.length;
  askConfirm({ title: 'Exemples retirés', cancel: '', ok: 'Compris', text: `${n} contenu${pl(n)} de test retiré${pl(n)} :<span class="my-2 block max-h-40 overflow-y-auto rounded-xl bg-slate-900/[0.04] px-3 py-2 text-xs dark:bg-white/[0.05]">${names}</span>Tes propres éléments sont tous là${left ? `, ainsi que ${left} exemple${pl(left)} que tu avais modifié${pl(left)}` : ''}. Pour revenir en arrière : Paramètres › Copies de secours.` });
}
async function wipeAll() {
  if (!(await askConfirm({ title: 'Tout effacer ?', text: `Les ${state.items.length} élément${pl(state.items.length)}, leur historique et ta vie perso (proches, projets, Minitaku, carnet…) seront supprimés de ce navigateur${SYNC.on() ? ' <b>et de tes autres appareils synchronisés</b>' : ''}. Cette action est définitive (exporte d’abord une sauvegarde si besoin).`, ok: 'Tout effacer', danger: true }))) return;
  const bid = keepBackup('avant l’effacement');
  state.items = []; state.odo = {}; state.life = LIFE.normalizeLife({}); LIFE.roll(); save(); renderAll();
  toast('Hub vidé', 'Tu repars de zéro.', bid && (() => restoreBackup(bid, false)), 'info');
}

/* ============================================================
   Notifications & confirmation
   ============================================================ */
async function copyText(text, label = 'texte') {
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; }
  catch (e) { try { const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); ta.remove(); } catch (_) {} }
  if (ok) toast('Copié', `${cap(label)} : ${text}`, null, 'info'); else toast('Copie impossible', 'Sélectionne le texte à la main.', null, 'warn');
}
function toast(title, sub = '', undo = null, tone = 'success') {
  const T = { success: ['check', TONES.emerald], danger: ['trash-2', TONES.red], warn: ['triangle-alert', TONES.amber], info: ['info', TONES.indigo] }[tone] || ['check', TONES.emerald];
  const el = document.createElement('div');
  el.className = 'flex translate-y-2 items-start gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3.5 pr-2 opacity-0 shadow-xl backdrop-blur-xl transition duration-300 dark:border-white/10 dark:bg-pop2/95';
  el.innerHTML = `<span class="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg ${T[1]}"><i data-lucide="${T[0]}" class="h-4 w-4"></i></span><div class="min-w-0 flex-1"><p class="text-sm font-semibold">${esc(title)}</p>${sub ? `<p class="mt-0.5 text-xs muted">${esc(sub)}</p>` : ''}</div>${undo ? '<button type="button" class="btn btn-ghost shrink-0 px-2.5 py-1 text-xs" data-undo><i data-lucide="undo-2" class="h-3.5 w-3.5"></i>Annuler</button>' : ''}<button type="button" class="icon-btn h-7 w-7" data-x aria-label="Fermer"><i data-lucide="x" class="h-4 w-4"></i></button>`;
  const box = fEl('toasts');
  box.appendChild(el);
  while (box.children.length > 3) box.firstElementChild.remove();
  icons();
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('translate-y-2', 'opacity-0')));
  let closed = false;
  const close = () => { if (closed) return; closed = true; el.classList.add('opacity-0', 'translate-y-2'); setTimeout(() => el.remove(), 300); };
  const timer = setTimeout(close, undo ? 7000 : 4000);
  const u = el.querySelector('[data-undo]');
  if (u) u.addEventListener('click', () => { clearTimeout(timer); undo(); close(); toast('Action annulée', '', null, 'info'); });
  el.querySelector('[data-x]').addEventListener('click', () => { clearTimeout(timer); close(); });
}
let confirmResolve = null;
function askConfirm({ title, text, ok = 'Confirmer', cancel = 'Annuler', danger = false, icon = '' }) {
  return new Promise(res => {
    const root = fEl('confirm-root');
    root.innerHTML = `<div class="fixed inset-0 z-[70] grid place-items-center p-4" role="alertdialog" aria-modal="true" aria-labelledby="c-title">
      <div class="modal-backdrop absolute inset-0 bg-slate-950/60 backdrop-blur-sm" data-c="0"></div>
      <div class="modal-panel relative w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-pop">
        <span class="grid h-11 w-11 place-items-center rounded-2xl ${danger ? TONES.red : TONES.indigo}"><i data-lucide="${icon || (danger ? 'triangle-alert' : 'info')}" class="h-5 w-5"></i></span>
        <h3 id="c-title" class="mt-4 text-lg font-bold">${title}</h3>
        <p class="mt-1.5 text-sm muted">${text}</p>
        <div class="mt-6 flex justify-end gap-2">${cancel ? `<button type="button" class="btn btn-soft" data-c="0">${cancel}</button>` : ''}<button type="button" class="btn ${danger ? 'bg-red-600 text-white hover:bg-red-500' : 'btn-primary'}" data-c="1">${ok}</button></div>
      </div></div>`;
    icons();
    const finish = v => { root.innerHTML = ''; root.onclick = null; confirmResolve = null; res(v); };
    confirmResolve = finish;
    root.onclick = e => { const b = e.target.closest('[data-c]'); if (b) finish(b.dataset.c === '1'); };
    setTimeout(() => { const b = root.querySelector('[data-c="1"]'); if (b) b.focus(); }, 30);
  });
}

/* ============================================================
   Nouvelle version
   outils/publier.sh écrit la date de mise en ligne dans la page (balise hub-version) et dans version.txt.
   Celle du site est plus récente que celle de la page ouverte : une fenêtre propose de réactualiser.
   ============================================================ */
const UPDATE = (() => {
  const DATE = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/;
  const newer = (a, b) => DATE.test(a) && DATE.test(b) && a > b;
  const stampOf = html => (/hub-version" content="([^"]*)"/.exec(html) || [])[1] || '';
  const get = url => fetch(url, { cache: 'no-cache' }).then(r => (r.ok ? r.text() : '')).catch(() => '');
  /* « new » : une nouvelle version est là ; « soon » : annoncée, mais la page reçue est encore l'ancienne (réactualiser ne servirait à rien) */
  async function look(mine) {
    if (!newer((await get('version.txt')).trim(), mine)) return '';
    return newer(stampOf(await get('life-home-hub.html')), mine) ? 'new' : 'soon';
  }
  let mine = '', next = 0, open = false;
  async function check() {
    if (open || document.visibilityState !== 'visible' || Date.now() < next) return;
    next = Date.now() + 60000; // au plus une vérification par minute
    const found = await look(mine);
    if (found === 'soon') { next = 0; setTimeout(check, 30000); }
    if (found === 'new' && !open) { open = true; ask(); }
  }
  async function ask() {
    if (SYNC.busy()) return setTimeout(ask, 3000); // jamais pendant une saisie ni par-dessus une autre fenêtre
    const ok = await askConfirm({ title: 'Nouvelle version disponible', text: 'Le hub a été mis à jour. Réactualise la page pour l’utiliser : tes données ne bougent pas.', ok: '<i data-lucide="refresh-cw" class="h-4 w-4"></i>Réactualiser', cancel: 'Plus tard', icon: 'sparkles' });
    open = false;
    if (ok) { flushSave(); location.reload(); } else next = Date.now() + 30 * 60000; // « Plus tard » : reposé dans une demi-heure
  }
  function init() {
    mine = stampOf(document.head.innerHTML);
    if (!DATE.test(mine) || !/^https?:$/.test(location.protocol)) return;
    setTimeout(check, 3000);
    setInterval(check, 5 * 60000);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('online', check);
  }
  return { init, look, newer, stampOf };
})();

/* ============================================================
   Évènements
   ============================================================ */
document.addEventListener('click', e => { if (fEl('pop-root') && !e.target.closest('#pop-root,[data-action="postpone-menu"]')) closePop(); }, true);
fEl('main').addEventListener('scroll', closePop, { passive: true });
window.addEventListener('resize', closePop);
document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (!el || el.closest('#confirm-root')) return;
  const a = el.dataset.action, id = el.dataset.id, v = el.dataset.value;
  switch (a) {
    case 'nav': e.preventDefault(); if (el.dataset.recap) LIFE.openRecap(el.dataset.recap); nav(el.dataset.view); break;
    case 'copy': copyText(v, el.dataset.label); break;
    case 'fold': toggleFold(v); break;
    case 'week': ui.weekOff = +v ? 1 : 0; ui.weekDay = ''; renderView(); break;
    case 'bilan': ui.bilanOff = +v === -1 ? -1 : 0; nav('bilan'); break;
    case 'bilan-vu': BILAN.seen(v); renderView(); break;
    case 'cal': CAL.on(v); break;
    case 'bloc': LIFE.onBloc(v); break;
    case 'week-day': ui.weekDay = ui.weekDay === v ? '' : v; renderView(); break;
    case 'week-skip': ui.weekSkip = [...(ui.weekSkip || []).filter(x => x !== v), v]; renderView(); break;
    case 'goto': e.preventDefault(); nav(el.dataset.view, { status: el.dataset.status }); break;
    case 'add': openForm(null, el.dataset.cat || defaultCat(), { asset: el.dataset.asset || '' }); break;
    case 'edit': { const it = getItem(id); if (it) openFiche(it); break; }
    case 'edit-form': { const it = getItem(id); if (it) openForm(it); break; }
    case 'filters': ui.filters = !ui.filters; renderView(); break;
    case 'month': ui.month = +v || 0; renderView(); break;
    case 'veh': ui.veh = v; renderView(); break;
    case 'done': e.stopPropagation(); openDone(id); break;
    case 'postpone-menu': e.stopPropagation(); openPostpone(el); break;
    case 'postpone': closePop(); postpone(id, it => applyPostpone(it, +el.dataset.n, el.dataset.unit)); break;
    case 'postpone-to': postponeTo(id); break;
    case 'search-go': clearSearch(); ui.hit = el.dataset.find || ''; if (el.dataset.view === 'carnet') { nav('carnet', { note: el.dataset.tab }); break; } if (el.dataset.tab) { if (el.dataset.view === 'sport') ui.sport = el.dataset.tab; else ui.forme = el.dataset.tab; } nav(el.dataset.view); break;
    case 'note': nav('carnet', { note: id }); break;
    case 'note-part': { const p = fEl('view').querySelector(`[data-part="${v}"]`); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'start' }); break; }
    case 'notify-on': NOTIFY.enable(); break;
    case 'notify-off': NOTIFY.disable(); break;
    case 'notify-test': NOTIFY.check(true); break;
    case 'install': NOTIFY.install(); break;
    case 'status': ui.status = v; renderView(); break;
    case 'cat': ui.cat = v; renderView(); break;
    case 'mode': ui.mode = v; state.settings.listMode = v; save(); renderView(); break;
    case 'theme': toggleTheme(); break;
    case 'set-theme': setTheme(v); break;
    case 'forme': if (v === 'seances') { ui.sport = 'seance'; nav('sport'); break; } ui.forme = v; if (el.dataset.recap) LIFE.openRecap(el.dataset.recap); nav('forme'); break;
    case 'home': if (HOMES[v]) { state.settings.home = v; save(); renderView(); } break;
    case 'collapse': state.settings.collapsed = !state.settings.collapsed; save(); renderSidebar(); icons(); break;
    case 'space': e.preventDefault(); goSpace(el.dataset.space); break;
    case 'quick': openQuick(); break;
    case 'quick-item': { // la première ligne écrite pré-remplit la fiche complète
      const q = fEl('quick-text') ? smartParse(fEl('quick-text').value)[0] : null, r = q && q.kind === 'rdv' ? q : null;
      openForm(null, r ? guessCat(r.title) : defaultCat()); if (!q) break;
      fEl('f-title').value = r ? r.title : q.raw;
      if (r && r.date) fEl('f-date').value = r.date; if (r && r.time) fEl('f-time').value = r.time;
      if (r && r.freq) setFreq(r.freq.n, r.freq.unit); else if (r && r.date) setOnce();
      break;
    }
    case 'toggle-search': setSearch(fEl('search-wrap').classList.contains('hidden')); break;
    case 'clear-search': clearSearch(); break;
    case 'close-modal': closeModal(); break;
    case 'pick-cat': if (formCtx) syncCat(v, !formCtx.id); break;
    case 'tpl': applyTemplate(+el.dataset.index, el); break;
    case 'f-freq': setFreq(+el.dataset.n, el.dataset.unit); break;
    case 'f-date': applyDateChip(el); break;
    case 'f-anchor': setAnchor(v); break;
    case 'delete': if (formCtx) deleteItem(formCtx.id); break;
    case 'form-done': if (formCtx) { const fid = formCtx.id; closeModal(); openDone(fid); } break;
    case 'reactivate': if (formCtx) reactivate(formCtx.id); break;
    case 'export': exportJSON(); break;
    case 'autofile-choose': AUTOFILE.choose(); break;
    case 'autofile-resume': AUTOFILE.resume(); break;
    case 'autofile-stop': AUTOFILE.stop(); break;
    case 'autofile-copies': openCopies(); break;
    case 'restore-copy': restoreCopy(id); break;
    case 'sync-now': SYNC.now(); break;
    case 'sync-versions': openCopies(true); break;
    case 'files-sweep': FILES.sweep(); break;
    case 'file-open': FILES.open(id, el.dataset.file); break;
    case 'file-del': FILES.remove(id, el.dataset.file); break;
    case 'file-close': FILES.close(); break;
    case 'sync-off': SYNC.disconnect(); break;
    case 'push-on': PUSH.enable(); break;
    case 'push-off': PUSH.disable(); break;
    case 'export-later': state.settings.exportSnooze = Date.now(); save(); renderView(); break;
    case 'restore': restoreBackup(id); break;
    case 'import': fEl('import-file').click(); break;
    case 'ics': exportICS(); break;
    case 'purge-demo': purgeDemo(); break;
    case 'wipe': wipeAll(); break;
    case 'q-later': state.settings.qLater = true; save(); renderView(); break;
  }
});
document.addEventListener('change', e => {
  const k = e.target.dataset && e.target.dataset.change;
  if (!k) return;
  if (k === 'sort') { ui.sort = e.target.value; renderView(); return; }
  if (k === 'odo') {
    const name = e.target.dataset.asset, km = parseInt(e.target.value, 10), known = odoOf(name);
    if (!name) return;
    if (!(km > 0)) { delete state.odo[name]; save(); renderView(); return; }
    if (known && km < known.km) { toast('Kilométrage plus bas que le dernier connu', `${nfInt.format(known.km)} km notés le ${fmtDate(known.date)} : vérifie le compteur.`, null, 'warn'); e.target.value = known.km; return; }
    state.odo[name] = { ...state.odo[name], km, date: fmt(today()) }; save(); renderAll();
    toast('Compteur mis à jour', `${name} : ${nfInt.format(km)} km`);
    return;
  }
  if (k === 'urgentDays' || k === 'soonDays') {
    const s = state.settings;
    s[k] = Math.min(k === 'urgentDays' ? 364 : 365, Math.max(k === 'urgentDays' ? 1 : 2, parseInt(e.target.value) || 1));
    if (s.urgentDays >= s.soonDays) { if (k === 'urgentDays') s.soonDays = s.urgentDays + 1; else s.urgentDays = s.soonDays - 1; }
    save(); renderAll();
    toast('Seuils d’alerte mis à jour', `Urgent ≤ ${s.urgentDays} j · Bientôt ≤ ${s.soonDays} j`);
  }
});
let qTimer = null;
fEl('search').addEventListener('input', e => {
  ui.q = e.target.value;
  updateSearchUI();
  clearTimeout(qTimer);
  qTimer = setTimeout(() => {
    if (ui.q.trim() && (ui.view === 'semaine' || ui.view === 'bilan' || ui.view === 'settings' || ui.view === 'questionnaire' || VIEWS[ui.view].life)) nav('all');
    else renderView();
  }, 140);
});
fEl('import-file').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) importJSON(f); });
document.addEventListener('keydown', e => {
  const t = e.target, tag = t && t.tagName;
  const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable);
  if (e.key === 'Escape') {
    if (fEl('pop-root')) closePop();
    else if (confirmResolve) confirmResolve(false);
    else if (formCtx) closeModal();
    else if (t && t.id === 'search') { if (ui.q) clearSearch(); t.blur(); }
    return;
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (fEl('search-wrap').classList.contains('hidden') && window.innerWidth < 768) setSearch(true); fEl('search').focus(); fEl('search').select(); return; }
  if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Enter' && t && t.matches && t.matches('[data-action]:not(button):not(a)')) { e.preventDefault(); t.click(); return; }
  if (confirmResolve || formCtx) return;
  if (e.key === '/') { e.preventDefault(); fEl('search').focus(); }
  else if (e.key === 'n' || e.key === 'N') { e.preventDefault(); openForm(null, defaultCat()); }
  else if (e.key === 'a' || e.key === 'A') { e.preventDefault(); openQuick(); }
});
window.addEventListener('hashchange', route);
window.matchMedia('(min-width: 1280px)').addEventListener('change', () => { if (ui.view === 'semaine' && !formCtx) renderView(); });
/* Une frappe en attente d'enregistrement est écrite dès que la page passe en arrière-plan ou se ferme */
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('textarea.line')) { e.preventDefault(); e.target.blur(); } });
const flushSave = () => { if (unsaved) save(); AUTOFILE.flush(); SYNC.flush(); };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSave(); });
window.addEventListener('pagehide', flushSave);
/* Un autre onglet a enregistré : on reprend son état, sinon le prochain enregistrement d'ici écraserait le sien */
window.addEventListener('storage', e => {
  if (e.storageArea !== localStorage || e.newValue == null) return;
  try {
    if (e.key === STORE_KEY) {
      const fresh = parseState(JSON.parse(e.newValue));
      if (!fresh) return;
      if (confirmResolve) confirmResolve(false); // une confirmation en cours porte sur l'ancien état
      fEl('toasts').innerHTML = '';               // idem pour les boutons « Annuler »
      adopt(fresh);
      unsaved = false;
      if (formCtx && formCtx.id && !getItem(formCtx.id)) closeModal();
      renderAll();
    } else if (e.key === Q.key) {
      Q.restore(JSON.parse(e.newValue), false);
      if (ui.view === 'questionnaire') renderView();
    } else if (e.key === BACKUP_KEY && ui.view === 'settings') renderView();
  } catch (err) { console.warn('Synchronisation entre onglets impossible', err); }
});
