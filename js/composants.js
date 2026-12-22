/* Life & Home Hub : Composants, Projection sur 12 mois. Chargé par life-home-hub.html, dans l'ordre des fichiers js/. */
'use strict';

/* ============================================================
   Composants
   ============================================================ */
function kpi({ icon, label, value, sub = '', tone = 'indigo', attrs = '', small = false }) {
  return `<div class="card relative overflow-hidden p-3.5 sm:p-5 ${attrs ? 'cursor-pointer transition hover:-translate-y-0.5 hover:shadow-md' : ''}" ${attrs} ${attrs ? 'tabindex="0" role="button"' : ''}>
    <div class="flex items-start justify-between gap-2 sm:items-center sm:gap-3"><span class="line-clamp-2 text-xs font-semibold leading-tight muted sm:line-clamp-1 sm:text-sm">${label}</span><span class="grid h-8 w-8 shrink-0 place-items-center rounded-xl sm:h-9 sm:w-9 ${TONES[tone]}"><i data-lucide="${icon}" class="h-4 w-4 sm:h-[18px] sm:w-[18px]"></i></span></div>
    <div class="mt-2 sm:mt-3 ${small ? 'truncate text-lg sm:text-xl' : 'text-2xl sm:text-3xl'} font-extrabold tracking-tight tabular-nums">${value}</div>
    <div class="mt-0.5 line-clamp-2 text-[11px] leading-snug muted sm:mt-1 sm:line-clamp-1 sm:text-xs">${sub}</div>
  </div>`;
}
function panelHead(icon, tone, title, sub, extra = '') {
  return `<div class="mb-4 flex items-center gap-3"><span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl ${TONES[tone]}"><i data-lucide="${icon}" class="h-[18px] w-[18px]"></i></span><div class="min-w-0 flex-1"><h2 class="font-bold leading-tight">${title}</h2><p class="truncate text-xs muted">${sub}</p></div>${extra}</div>`;
}
/* Bandeau d'une ligne (le détail n'apparaît que sur grand écran) */
const bannerLine = (tone, icon, title, sub, btns) => `<section class="card mb-5 flex flex-wrap items-center justify-end gap-x-2 gap-y-2 py-2.5 pl-3.5 pr-2.5"><span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl ${TONES[tone]}"><i data-lucide="${icon}" class="h-[18px] w-[18px]"></i></span><p class="min-w-0 flex-1 basis-32 pl-1 text-sm leading-snug"><b>${title}</b><span class="hidden muted xl:inline"> · ${sub}</span></p>${btns}</section>`;
const linkBtn = (attrs, label) => `<button type="button" class="btn btn-ghost shrink-0 px-2.5 py-1.5 text-xs" ${attrs}>${label}<i data-lucide="arrow-right" class="h-3.5 w-3.5"></i></button>`;
const smallEmpty = (icon, t, sub) => `<div class="grid place-items-center rounded-2xl border border-dashed border-slate-300/80 px-4 py-10 text-center dark:border-white/10"><span class="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-500/10 text-emerald-500"><i data-lucide="${icon}" class="h-5 w-5"></i></span><p class="mt-3 text-sm font-semibold">${t}</p><p class="mt-0.5 text-xs muted">${sub}</p></div>`;

function doneBtn(it, compact = false) {
  if (it.archived || isQuietRenewal(it) || statusOf(it) === 'expired') return '';
  const g = it.cat === 'garantie';
  const label = g ? 'Archiver' : 'Fait';
  const done = `<button type="button" class="btn-done" data-action="done" data-id="${it.id}" title="${g ? 'Archiver la garantie' : 'Marquer comme fait : la date avance automatiquement'}" aria-label="${label} : ${esc(it.title)}"><i data-lucide="${g ? 'archive' : 'check'}" class="h-3.5 w-3.5"></i><span class="${compact ? 'hidden sm:inline' : ''}">${label}</span></button>`;
  if (g || it.autoRenew) return done;
  return `<span class="inline-flex shrink-0 items-center gap-1"><button type="button" class="icon-btn h-[30px] w-[30px] rounded-lg" data-action="postpone-menu" data-id="${it.id}" title="Reporter" aria-label="Reporter : ${esc(it.title)}" aria-haspopup="menu"><i data-lucide="calendar-clock" class="h-4 w-4"></i></button>${done}</span>`;
}

/* Petit menu « Reporter » ouvert sous le bouton : délais courants, ou jour choisi dans le calendrier */
const POSTPONE = [[1, 'week', '+1 semaine'], [2, 'week', '+2 semaines'], [1, 'month', '+1 mois'], [3, 'month', '+3 mois']];
function closePop() { const p = fEl('pop-root'); if (p) p.remove(); }
function openPostpone(btn) {
  const it = getItem(btn.dataset.id); if (!it) return;
  const open = fEl('pop-root'), same = open && open.dataset.id === it.id;
  closePop();
  if (same) return;
  const r = btn.getBoundingClientRect(), menu = document.createElement('div');
  menu.id = 'pop-root'; menu.dataset.id = it.id; menu.setAttribute('role', 'menu');
  menu.className = 'fixed z-[60] w-60 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl dark:border-white/10 dark:bg-pop2';
  menu.innerHTML = `<p class="px-2.5 pb-1 pt-1.5 text-[11px] font-bold uppercase tracking-wider muted">Reporter${daysUntil(it.nextDate) < 0 ? ' (depuis aujourd’hui)' : ''}</p>` + POSTPONE.map(([n, u, l]) => `<button type="button" role="menuitem" class="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm font-medium transition hover:bg-slate-900/5 dark:hover:bg-white/[0.06]" data-action="postpone" data-id="${it.id}" data-n="${n}" data-unit="${u}">${l}<span class="text-xs muted">${dfShort.format(addPeriod(daysUntil(it.nextDate) < 0 ? today() : parse(it.nextDate), n, u))}</span></button>`).join('')
    + `<div class="mt-1 border-t border-slate-200/80 px-2.5 pb-1.5 pt-2 dark:border-white/[0.07]"><label class="text-xs font-semibold muted" for="pop-date">Choisir une date</label><div class="mt-1 flex gap-2"><input id="pop-date" type="date" class="input min-w-0 flex-1 px-2.5 py-2" min="${fmt(today())}" max="2099-12-31" value="${daysUntil(it.nextDate) < 0 ? fmt(today()) : it.nextDate}" /><button type="button" class="btn btn-primary shrink-0 px-3" data-action="postpone-to" data-id="${it.id}">OK</button></div></div>`;
  document.body.appendChild(menu);
  const day = menu.querySelector('#pop-date');
  // Un clic n'importe où dans le champ ouvre le calendrier, pas seulement sur son icône
  day.addEventListener('click', () => { try { day.showPicker(); } catch { /* navigateur ancien : saisie au clavier */ } });
  day.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); postponeTo(it.id); } });
  const w = menu.offsetWidth, h = menu.offsetHeight;
  menu.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.right - w)) + 'px';
  menu.style.top = (r.bottom + h + 8 > window.innerHeight ? Math.max(8, r.top - h - 6) : r.bottom + 6) + 'px';
  const first = menu.querySelector('button[data-action]'); if (first) first.focus({ preventScroll: true });
}
function postponeTo(id) {
  const day = fEl('pop-date'), v = day ? day.value : '', it = getItem(id); if (!it) return;
  if (!ISO.test(v) || parse(v) < today()) { toast('Date à corriger', 'Choisissez aujourd’hui ou un jour à venir.'); if (day) day.focus(); return; }
  closePop();
  if (v !== it.nextDate) postpone(id, x => applyMove(x, v));
}
function postpone(id, move) {
  const it = getItem(id); if (!it) return;
  const before = it.nextDate, shifted = it.shiftedFrom;
  move(it); if (formCtx && formCtx.fiche) closeModal();
  save(); renderAll();
  toast(`« ${it.title} » ${it.nextDate < before ? 'avancé' : 'reporté'}`, `${dateLabel(it)} : ${fmtDate(it.nextDate)} (${relLabel(it).toLowerCase()})`, () => { const x = getItem(id); if (x) { x.nextDate = before; x.shiftedFrom = shifted; save(); renderAll(); } });
}

/* Fenêtre « Marquer comme fait » : jour réel, relevé ou kilométrage.
   Les routines (souvent quotidiennes) et les garanties se valident d'un clic. */
function openDone(id) {
  const it = getItem(id); if (!it) return;
  if (it.cat === 'routine' || it.cat === 'garantie') return markDone(id);
  closePop();
  formCtx = { doneId: id };
  const meter = it.cat === 'compteur', veh = it.cat === 'vehicule';
  const lastVal = meter ? it.history.find(h => h.value != null) : null, odo = veh ? odoOf(it.asset) : null, unit = meter ? meterUnit(it) : '';
  const field = (label, input, hint = '') => `<label class="block"><span class="label">${label}</span>${input}${hint ? `<span class="mt-1 block text-xs muted">${hint}</span>` : ''}</label>`;
  fEl('modal-root').innerHTML = `<div class="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="d-title">
    <div class="modal-backdrop absolute inset-0 bg-slate-950/60 backdrop-blur-sm" data-action="close-modal"></div>
    <form id="done-form" novalidate class="modal-panel relative w-full max-w-md overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-pop sm:rounded-3xl">
      <div class="flex items-center gap-3 border-b border-slate-200/80 px-5 py-4 dark:border-white/[0.07]">${catIcon(it.cat)}<div class="min-w-0 flex-1"><h2 id="d-title" class="font-bold">Marquer comme fait</h2><p class="truncate text-xs muted">${esc(it.title)}${it.asset ? ' · ' + esc(it.asset) : ''}</p></div><button type="button" class="icon-btn" data-action="close-modal" aria-label="Fermer"><i data-lucide="x" class="h-5 w-5"></i></button></div>
      <div class="grid gap-4 px-5 py-5 sm:grid-cols-2">
        <div class="sm:col-span-2">${field('Fait le', `<input id="d-date" type="date" class="input" value="${fmt(today())}" max="${fmt(today())}" required />`)}</div>
        ${meter ? `<div class="sm:col-span-2">${field(`Relevé du compteur${unit ? ` (${unit})` : ''}`, `<input id="d-value" type="number" min="0" step="any" inputmode="decimal" class="input tabular-nums" placeholder="Index affiché" />`, lastVal ? `Dernier relevé : ${nfInt.format(lastVal.value)}${unit ? ' ' + unit : ''} le ${fmtDate(lastVal.date)}` : 'Le hub calculera ta consommation à partir du deuxième relevé.')}</div>` : ''}
        ${veh ? `<div class="sm:col-span-2">${field('Kilométrage du véhicule', `<input id="d-km" type="number" min="0" step="1" inputmode="numeric" class="input tabular-nums" placeholder="${odo ? nfInt.format(odo.km) : 'Compteur actuel'}" />`, it.km ? `Sert à suivre l’intervalle de ${nfInt.format(it.km)} km.${odo ? ` Dernier connu : ${nfInt.format(odo.km)} km.` : ''}` : odo ? `Dernier connu : ${nfInt.format(odo.km)} km.` : 'Facultatif.')}</div>` : ''}
        <p id="d-error" class="hidden rounded-xl bg-red-500/10 px-3 py-2 text-sm font-medium text-red-600 dark:text-red-400 sm:col-span-2" role="alert"></p>
      </div>
      <div class="flex justify-end gap-2 border-t border-slate-200/80 px-5 py-4 dark:border-white/[0.07]"><button type="button" class="btn btn-soft" data-action="close-modal">Annuler</button><button type="submit" class="btn btn-primary"><i data-lucide="check" class="h-4 w-4"></i>Valider</button></div>
    </form></div>`;
  fEl('done-form').addEventListener('submit', submitDone);
  document.body.style.overflow = 'hidden';
  icons();
  setTimeout(() => { const f = fEl('d-value') || fEl('d-km') || fEl('done-form').querySelector('[type=submit]'); if (f) f.focus({ preventScroll: true }); }, 60);
}
function submitDone(e) {
  e.preventDefault();
  const id = formCtx && formCtx.doneId, it = id && getItem(id); if (!it) return closeModal();
  const err = m => { const p = fEl('d-error'); p.textContent = m; p.classList.remove('hidden'); };
  const date = fEl('d-date').value;
  if (!ISO.test(date) || parse(date) > today()) return err('Indique un jour passé ou aujourd’hui.');
  const o = { date };
  const v = fEl('d-value'), k = fEl('d-km');
  if (v && v.value.trim() !== '') {
    o.value = parseFloat(v.value.replace(',', '.'));
    const prev = it.history.filter(h => h.value != null && h.date <= date)[0];
    if (!Number.isFinite(o.value) || o.value < 0) return err('Le relevé doit être un nombre positif.');
    if (prev && o.value < prev.value) return err(`Ce relevé est plus petit que le précédent (${nfInt.format(prev.value)}).`);
  }
  if (k && k.value.trim() !== '') {
    o.km = parseInt(k.value, 10);
    if (!(o.km > 0)) return err('Le kilométrage doit être un nombre positif.');
  }
  closeModal(); markDone(id, o);
}

/* Infos suivies : kilomètres restants, dernier relevé et consommation, hausse de prix */
function trackLine(it) {
  const parts = [];
  const k = kmInfo(it);
  if (k) {
    if (k.left !== null) {
      const ks = kmStatus(it), over = k.left > 0 && k.estLeft != null && k.estLeft <= 0;
      const est = k.left <= 0 || !k.dueDate ? '' : over ? ' · sans doute atteint depuis, note le compteur' : ` · vers le ${fmtDate(k.dueDate)}`;
      parts.push(`<span class="inline-flex items-center gap-1 ${ks !== 'ok' ? REL_CLS[ks] : over ? REL_CLS.soon : 'muted'}" ${est ? `title="Estimation : ${nfInt.format(k.perYear)} km par an depuis le dernier kilométrage noté (${nfInt.format(k.current)} km)"` : ''}><i data-lucide="gauge" class="h-3.5 w-3.5"></i>${kmText(k)}${est}</span>`);
    }
    else parts.push(`<span class="inline-flex items-center gap-1 muted" title="Saisis le kilométrage en validant « Fait » et note le compteur du véhicule"><i data-lucide="gauge" class="h-3.5 w-3.5"></i>${k.last === null ? 'Km du dernier passage à noter' : 'Compteur du véhicule à noter'}</span>`);
  }
  if (it.cat === 'compteur') {
    const m = meterStats(it), u = meterUnit(it), U = u ? ' ' + u : '';
    parts.push(m ? `<span class="muted">Relevé ${nfInt.format(m.last.value)}${U}${m.perMonth != null ? ` · ≈ ${nfInt.format(Math.round(m.perMonth))}${U}/mois` : ''}</span>` : '<span class="muted">Note l’index en validant « Fait »</span>');
  }
  if (it.shiftedFrom && it.anchor === 'due' && !it.archived) parts.push(`<span class="chip" title="Reporté : le rythme repartira de la date d’origine une fois fait"><i data-lucide="clock" class="h-3 w-3"></i>Prévu le ${fmtDate(it.shiftedFrom)}</span>`);
  const ci = cancelInfo(it);
  if (ci) {
    const tip = `Dernier jour pour résilier avant ${ci.term === (it.contract.commitEnd || '') ? 'la fin d’engagement' : 'la reconduction'} du ${fmtDate(ci.term)}${ci.notice ? ` · préavis de ${ci.notice} mois` : ''}`;
    parts.push(ci.alert ? `<span class="chip !bg-amber-400/15 !text-amber-800 dark:!text-amber-300" title="${tip}"><i data-lucide="calendar-x" class="h-3 w-3"></i>À résilier avant le ${fmtDate(ci.by)}</span>`
      : `<span class="inline-flex items-center gap-1 muted" title="${tip}"><i data-lucide="calendar-x" class="h-3.5 w-3.5"></i>${ci.missed ? 'Reconduction engagée · r' : 'R'}ésiliable jusqu’au ${fmtDate(ci.by)}</span>`);
    if (ci.committed) parts.push(`<span class="chip" title="Fin d’engagement">Engagé jusqu’au ${fmtDate(it.contract.commitEnd)}</span>`);
  }
  const r = !it.archived && priceRise(it);
  if (r) parts.push(`<span class="chip !bg-red-500/10 !text-red-600 dark:!text-red-400" title="Hausse de prix : ${eur(r.from)} → ${eur(r.to)} (${fmtDate(r.date)})"><i data-lucide="trending-up" class="h-3 w-3"></i>+${Math.round(r.pct)} %</span>`);
  return parts.length ? `<div class="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs [&_svg]:shrink-0">${parts.join('')}</div>` : '';
}
/* Références du contrat : un clic copie ; le téléphone et l'espace client s'ouvrent */
function contractLine(it) {
  const c = it.contract; if (!c || !(c.ref || c.client || c.phone || c.url)) return '';
  const copy = (label, v, icon) => `<button type="button" class="chip max-w-full transition hover:!bg-indigo-500/15 hover:!text-indigo-700 dark:hover:!text-indigo-300" data-action="copy" data-value="${esc(v)}" data-label="${label}" title="Copier : ${label}" aria-label="Copier ${label} : ${esc(v)}"><i data-lucide="${icon}" class="h-3 w-3 shrink-0"></i><span class="truncate">${esc(v)}</span><i data-lucide="copy" class="h-3 w-3 shrink-0 opacity-60"></i></button>`;
  const link = (href, icon, label, ext) => `<a class="chip transition hover:!bg-indigo-500/15 hover:!text-indigo-700 dark:hover:!text-indigo-300" href="${esc(href)}" ${ext ? 'target="_blank" rel="noopener noreferrer"' : ''} data-action="link" title="${label}"><i data-lucide="${icon}" class="h-3 w-3"></i>${label}</a>`;
  return `<div class="mt-2 flex flex-wrap items-center gap-1.5">${c.ref ? copy('n° de contrat', c.ref, 'file-text') : ''}${c.client ? copy('n° client', c.client, 'user-round') : ''}${c.phone ? copy('téléphone', c.phone, 'phone') + link('tel:' + c.phone.replace(/[^\d+]/g, ''), 'phone-call', 'Appeler', false) : ''}${c.url ? link(c.url, 'external-link', 'Espace client', true) : ''}</div>`;
}

function warrantyCard(it) {
  const st = dispStatus(it), S = STATUS[st];
  const T = today(), end = parse(it.nextDate), start = it.startDate ? parse(it.startDate) : null;
  const pct = start && end > start ? Math.min(100, Math.max(0, ((T - start) / (end - start)) * 100)) : null;
  return `<article class="card relative flex cursor-pointer flex-col p-4 pl-5 transition hover:-translate-y-0.5 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60 ${it.archived ? 'opacity-70' : ''}" data-action="edit" data-id="${it.id}" tabindex="0">
    <span class="absolute inset-y-4 left-0 w-1 rounded-r-full" style="background:${S.bar}"></span>
    <div class="flex items-start gap-3">
      ${catIcon(it.cat)}
      <div class="min-w-0 flex-1">
        <div class="flex items-start justify-between gap-2"><h3 class="line-clamp-2 font-semibold leading-snug">${esc(it.title)}</h3>${pill(st)}</div>
        <p class="mt-1 text-xs muted">${start ? 'Acheté le ' + fmtDate(it.startDate) : 'Date d’achat non renseignée'}</p>
      </div>
    </div>
    <div class="mt-4 flex-1">
      <div class="flex items-center justify-between text-xs"><span class="muted">Fin de garantie</span><span class="font-semibold">${fmtDate(it.nextDate)}</span></div>
      ${pct !== null ? `<div class="mt-2 h-2 overflow-hidden rounded-full bg-slate-900/5 dark:bg-white/10" title="${Math.round(pct)} % de la garantie écoulée"><div class="h-full rounded-full" style="width:${pct}%;background:${S.bar}"></div></div>` : ''}
      <div class="mt-2.5 flex items-center justify-between gap-2"><span class="text-xs ${relCls(st)}">${relLabel(it)}</span>${doneBtn(it)}</div>
    </div>
    ${it.notes ? `<p class="mt-3 line-clamp-2 text-xs muted">${esc(it.notes)}</p>` : ''}
  </article>`;
}

/* Rond « Fait » au bout d'une ligne. Le bouton « Reporter » n'est visible qu'à la souris : au doigt, on balaie la ligne vers la gauche. */
function roundDone(it, small = '') {
  if (it.archived || isQuietRenewal(it) || statusOf(it) === 'expired') return '';
  const g = it.cat === 'garantie', label = g ? 'Archiver' : 'Fait';
  const later = g || it.autoRenew ? '' : `<button type="button" class="icon-btn pointer-events-none absolute right-11 opacity-0 ${small ? '' : 'lg:pointer-events-auto lg:static lg:opacity-100'}" ${small ? 'tabindex="-1"' : ''} data-action="postpone-menu" data-id="${it.id}" title="Reporter" aria-label="Reporter : ${esc(it.title)}" aria-haspopup="menu"><i data-lucide="calendar-clock" class="h-4 w-4"></i></button>`;
  return `${later}<button type="button" class="rond ${small}" data-action="done" data-id="${it.id}" title="${label}" aria-label="${label} : ${esc(it.title)}"><span><i data-lucide="${g ? 'archive' : 'check'}" class="h-4 w-4"></i></span></button>`;
}
/* Une échéance sur une ligne : sub = ce qui est écrit dessous, right = ce qui précède le rond */
const lineTitle = (t, extra = '') => `<div class="text-[15px] font-semibold leading-snug [overflow-wrap:anywhere]">${t}${extra}</div>`;
function lineItem(it, { sub = null, right = '', tick = true, extra = '' } = {}) {
  const s = sub === null ? [`<span class="${relCls(dispStatus(it))}">${relLabel(it)}</span>`, it.asset && `<span class="muted">${esc(it.asset)}</span>`].filter(Boolean).join('<span class="muted"> · </span>') : sub;
  const round = tick ? roundDone(it) : '';
  return `<li ${tick ? 'data-swipe' : ''} class="ligne ${round ? '' : 'pr-3'}" data-action="edit" data-id="${it.id}" tabindex="0">${catIcon(it.cat, 'sm')}<div class="min-w-0 flex-1">${lineTitle(esc(it.title), it.files.length ? ' <i data-lucide="paperclip" class="inline h-3.5 w-3.5 align-baseline muted"></i>' : '')}${s ? `<div class="text-[13px] leading-snug">${s}</div>` : ''}${extra}</div>${right}${round}</li>`;
}
/* Date à droite d'une ligne : « 12 déc. », l'année seulement si ce n'est pas celle-ci */
const dfDM = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }), dfMY = new Intl.DateTimeFormat('fr-FR', { month: 'short', year: 'numeric' });
const shortDate = d => (d.getFullYear() === today().getFullYear() ? dfDM : dfMY).format(d);
const sideText = t => `<span class="shrink-0 text-right text-[13px] font-semibold tabular-nums muted">${t}</span>`;
const lineDate = it => sideText(it.time && daysUntil(it.nextDate) === 0 ? hourText(it.time) : shortDate(parse(it.nextDate)));
const tagVerify = it => (it.verify ? '<span class="chip mt-1 !bg-sky-500/15 !text-sky-700 dark:!text-sky-300">À vérifier</span>' : '');
/* Ligne des pages par thème : le rythme et les infos suivies en plus */
function moduleLine(it) {
  const st = dispStatus(it), quiet = isQuietRenewal(it);
  const s = [quiet ? `<span class="muted">Reconduit le ${shortDate(parse(it.nextDate))}</span>` : `<span class="${relCls(st)}">${relLabel(it)}</span>`, `<span class="muted">${freqLabel(it.freq)}${it.km ? `, ${nfInt.format(it.km)} km` : ''}</span>`, it.asset && `<span class="muted">${esc(it.asset)}</span>`].filter(Boolean).join('<span class="muted"> · </span>');
  return lineItem(it, { sub: s, right: it.cost ? `<span class="shrink-0 text-right text-sm font-bold leading-tight tabular-nums">${costText(it).replace(/\/(mois|an)$/, '<span class="block text-xs font-medium muted">par $1</span>')}</span>` : lineDate(it), extra: trackLine(it) + tagVerify(it) });
}
function rowItem(it) {
  return lineItem(it, { sub: `<span class="${relCls(dispStatus(it))}">${relLabel(it)}</span> <span class="muted">· ${fmtWhen(it)}</span>`, right: it.cost ? `<div class="hidden text-sm font-semibold tabular-nums sm:block">${costText(it)}</div>` : '' });
}
const lineGroup = (title, n, lines, cls = '') => `<section class="mb-5"><h2 class="titre-g ${cls}">${title}<small>${n}</small></h2><ul class="card groupe overflow-hidden">${lines.join('')}</ul></section>`;

function itemRow(it, priced) {
  const st = dispStatus(it);
  return `<tr class="cursor-pointer transition hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.03]" data-action="edit" data-id="${it.id}">
    <td class="px-4 py-3"><div class="flex items-center gap-3">${catIcon(it.cat, 'sm')}<div class="min-w-0"><div class="max-w-[280px] truncate font-semibold">${esc(it.title)}</div><div class="text-xs muted">${CATS[it.cat].short}${it.asset ? ' · ' + esc(it.asset) : ''}</div>${trackLine(it)}</div></div></td>
    <td class="whitespace-nowrap px-3 py-3 text-xs muted">${freqLabel(it.freq)}${it.km ? `<br>${nfInt.format(it.km)} km` : ''}</td>
    <td class="whitespace-nowrap px-3 py-3"><div class="font-medium">${fmtWhen(it)}</div><div class="text-xs ${relCls(st)}">${relLabel(it)}</div></td>
    <td class="px-3 py-3">${pill(st)}</td>
    ${priced ? `<td class="whitespace-nowrap px-3 py-3 text-right">${costBlock(it)}</td>` : ''}
    <td class="px-4 py-3"><div class="flex items-center justify-end gap-1">${doneBtn(it, true)}<button type="button" class="icon-btn h-8 w-8" data-action="edit" data-id="${it.id}" aria-label="Modifier"><i data-lucide="pencil" class="h-4 w-4"></i></button></div></td>
  </tr>`;
}
function itemTable(items) {
  const priced = items.some(i => i.cost); // colonne « Prix » : seulement s'il y a un contrat chiffré
  return `<div class="card overflow-hidden"><div class="overflow-x-auto"><table class="w-full min-w-[760px] text-sm">
    <thead><tr class="border-b border-slate-200/80 text-left text-[11px] uppercase tracking-wider muted dark:border-white/[0.07]">
      <th class="px-4 py-3 font-semibold">Élément</th><th class="px-3 py-3 font-semibold">Fréquence</th><th class="px-3 py-3 font-semibold">Échéance</th><th class="px-3 py-3 font-semibold">Statut</th>${priced ? '<th class="px-3 py-3 text-right font-semibold">Prix</th>' : ''}<th class="px-4 py-3 text-right font-semibold">Actions</th>
    </tr></thead>
    <tbody class="divide-y divide-slate-200/70 dark:divide-white/[0.05]">${items.map(i => itemRow(i, priced)).join('')}</tbody>
  </table></div></div>`;
}
function listInner(items, renderer = null) {
  const line = ui.mode === 'table' ? i => rowItem(i) : moduleLine, list = cls => `<ul class="card groupe overflow-hidden ${cls}">${items.map(line).join('')}</ul>`;
  if (ui.mode === 'table') return `${list('md:hidden')}<div class="hidden md:block">${itemTable(items)}</div>`; // un tableau ne tient pas sur un téléphone
  return renderer ? `<div class="grid gap-3 sm:grid-cols-2 sm:gap-4">${items.map(renderer).join('')}</div>` : list('');
}
const filterEmpty = () => `<div class="rounded-2xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm muted dark:border-white/10">${ui.q || ui.status !== 'all' ? 'Aucun élément pour ce filtre.' : 'Aucun élément pour l’instant.'}</div>`;

function sectionBlock({ cat, title, icon, items, renderer = null }) {
  const annual = sum(items.map(annualCost));
  const meta = [`${items.length} élément${pl(items.length)}`, annual ? `${eur0(annual)} /an` : ''].filter(Boolean).join(' · ');
  const col = catColor(cat);
  return `<section class="mb-7">
    <div class="mb-2.5 flex items-center gap-3">
      <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl" style="background:${hexA(col, 0.14)};color:${col}"><i data-lucide="${icon}" class="h-[18px] w-[18px]"></i></span>
      <div class="min-w-0"><h2 class="font-bold leading-tight">${title}</h2><p class="text-xs muted">${meta}</p></div>
      <button type="button" class="btn btn-soft ml-auto px-3 py-1.5 text-xs" data-action="add" data-cat="${cat}"><i data-lucide="plus" class="h-3.5 w-3.5"></i><span class="hidden sm:inline">Ajouter</span></button>
    </div>
    ${items.length ? listInner(items, renderer) : filterEmpty()}
  </section>`;
}

function catChips() {
  const list = [['all', 'Toutes', 'layout-grid'], ...CAT_ORDER.map(c => [c, CATS[c].short, CATS[c].icon])];
  return `<div class="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">${list.map(([k, l, ic]) => `<button type="button" class="fchip ${ui.cat === k ? 'on' : ''}" data-action="cat" data-value="${k}" aria-pressed="${ui.cat === k}"><i data-lucide="${ic}" class="h-3.5 w-3.5"></i>${l}</button>`).join('')}</div>`;
}
/* Barre du haut d'une page d'échéances : trois onglets, et les filtres fins derrière le bouton */
const FILTERS = { late: ['En retard', 'bg-red-500'], urgent: ['Urgent', 'bg-orange-500'], soon: ['Bientôt', 'bg-amber-400'], done: ['Fait', 'bg-slate-400'], verify: ['À vérifier', 'bg-sky-500'] };
function toolbar(scopeItems, { cats = false } = {}) {
  const count = k => scopeItems.filter(it => passStatus(it, k)).length;
  const seg = [['todo', 'À faire'], ['ok', 'À venir'], ['all', 'Tout']].map(([k, l]) => `<button type="button" class="${ui.status === k ? 'on' : ''}" data-action="status" data-value="${k}" aria-pressed="${ui.status === k}">${l} <span class="font-semibold tabular-nums opacity-70">${count(k)}</span></button>`).join('');
  const active = [FILTERS[ui.status] && ['status', FILTERS[ui.status][0]], cats && ui.cat !== 'all' && ['cat', CATS[ui.cat].short]].filter(Boolean);
  const titles = { late: 'La date est passée', urgent: `En retard ou dans moins de ${state.settings.urgentDays} jours`, soon: `Dans moins de ${state.settings.soonDays} jours`, done: 'Fait ces 30 derniers jours, archivé ou expiré', verify: 'Dates estimées par le questionnaire : à confirmer' };
  const chips = Object.entries(FILTERS).filter(([k]) => k !== 'verify' || ui.status === k || count(k)).map(([k, [l, dot]]) => `<button type="button" class="fchip ${ui.status === k ? 'on' : ''}" data-action="status" data-value="${ui.status === k ? 'all' : k}" title="${titles[k]}" aria-pressed="${ui.status === k}"><span class="h-1.5 w-1.5 rounded-full ${dot}"></span>${l}<span class="tabular-nums opacity-60">${count(k)}</span></button>`).join('');
  const sort = `<label class="relative"><span class="sr-only">Trier</span><select data-change="sort" class="input w-auto cursor-pointer py-1.5 pl-3 pr-8 text-xs font-semibold">${[['date', 'Tri : échéance'], ...(ui.view === 'contrats' ? [['cost', 'Tri : prix']] : []), ['name', 'Tri : nom']].map(([v, l]) => `<option value="${v}" ${ui.sort === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
  const mode = `<div class="hidden rounded-xl bg-slate-900/5 p-1 dark:bg-white/[0.05] md:flex" role="group" aria-label="Affichage"><button type="button" class="seg ${ui.mode === 'cards' ? 'on' : ''}" data-action="mode" data-value="cards" title="Liste" aria-label="Affichage en liste"><i data-lucide="list" class="h-4 w-4"></i></button><button type="button" class="seg ${ui.mode === 'table' ? 'on' : ''}" data-action="mode" data-value="table" title="Tableau" aria-label="Affichage en tableau"><i data-lucide="table-2" class="h-4 w-4"></i></button></div>`;
  const row = h => `<div class="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">${h}</div>`;
  const searchNote = ui.q ? `<div class="flex flex-wrap items-center gap-2 text-sm muted"><i data-lucide="search" class="h-4 w-4"></i>Résultats pour « <span class="font-semibold text-slate-900 dark:text-white">${esc(ui.q)}</span> »<button type="button" class="btn btn-ghost px-2 py-1 text-xs" data-action="clear-search">Effacer</button></div>` : '';
  return `<div class="mb-5 space-y-3"><div class="flex items-center gap-2"><div class="choix mb-0 min-w-0 flex-1 sm:max-w-md" role="group" aria-label="Échéances affichées">${seg}</div><button type="button" class="grid h-[50px] w-[50px] shrink-0 place-items-center rounded-2xl border transition ${ui.filters ? 'border-indigo-500 text-indigo-600 dark:text-indigo-300' : 'border-slate-200/80 bg-white/75 muted hover:text-slate-900 dark:border-white/[0.07] dark:bg-carte dark:hover:text-white'}" data-action="filters" aria-expanded="${!!ui.filters}" aria-label="Filtres et tri" title="Filtres et tri"><i data-lucide="sliders-horizontal" class="h-5 w-5"></i></button></div>
    ${ui.filters ? `<div class="space-y-2.5 rounded-2xl border border-slate-200/80 p-3 dark:border-white/[0.07] [&_.no-scrollbar]:!mx-0 [&_.no-scrollbar]:!px-0">${cats ? catChips() : ''}${row(chips)}<div class="flex flex-wrap items-center gap-2">${sort}${mode}</div></div>` : active.length ? row(active.map(([a, l]) => `<button type="button" class="fchip on" data-action="${a}" data-value="all" aria-label="Retirer le filtre ${esc(l)}">${esc(l)}<i data-lucide="x" class="h-3.5 w-3.5"></i></button>`).join('')) : ''}${searchNote}</div>`;
}

/* ============================================================
   Projection sur 12 mois
   ============================================================ */
function buildProjection(items, months = 12) {
  const T = today();
  const start = new Date(T.getFullYear(), T.getMonth(), 1);
  const end = new Date(T.getFullYear(), T.getMonth() + months, 1);
  const B = Array.from({ length: months }, (_, i) => ({ date: new Date(T.getFullYear(), T.getMonth() + i, 1), events: [] }));
  const idx = d => (d.getFullYear() - start.getFullYear()) * 12 + d.getMonth() - start.getMonth();
  const push = (d, it, late) => B[Math.max(0, idx(d))].events.push({ it, date: d, late });
  for (const it of items) {
    if (it.archived) continue;
    const once = it.freq.unit === 'once';
    let d = parse(it.nextDate);
    if (!d) continue;
    if (once) { if (!(it.cat === 'garantie' && d < T) && d < end) push(d, it, d < T); continue; }
    if (isQuietRenewal(it)) continue; // prélèvement automatique : rien à faire, donc rien à afficher
    let g = 0;
    if (it.anchor === 'due' && it.shiftedFrom) {
      if (d < end) push(d, it, d < T);
      const lim = d < T ? T : d;
      d = parse(it.shiftedFrom);
      while (d <= lim && g++ < 3000) d = addPeriod(d, it.freq.n, it.freq.unit);
    } else if (d < T) {
      push(d, it, true);
      if (it.anchor === 'done') d = addPeriod(T, it.freq.n, it.freq.unit);
      else while (d <= T && g++ < 3000) d = addPeriod(d, it.freq.n, it.freq.unit);
    }
    while (d < end && g++ < 3000) { push(d, it, false); d = addPeriod(d, it.freq.n, it.freq.unit); }
  }
  B.forEach(b => b.events.sort((a, c) => (c.late - a.late) || (a.date - c.date)));
  return B;
}
