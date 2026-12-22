/* Life & Home Hub : Formulaire. Chargé par life-home-hub.html, dans l'ordre des fichiers js/. */
'use strict';

/* ============================================================
   Formulaire (ajout rapide / modification)
   ============================================================ */
let formCtx = null;
function formHTML(it, isEdit) {
  const catBtns = CAT_ORDER.map(c => { const col = catColor(c); return `<button type="button" class="cat-pick flex flex-col items-center gap-1.5 rounded-2xl border border-slate-200 bg-white/50 px-1 py-2.5 text-[11px] font-semibold text-slate-600 transition hover:border-slate-300 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300 dark:hover:border-white/20" data-action="pick-cat" data-value="${c}" style="--c:${col}"><span class="grid h-8 w-8 place-items-center rounded-xl" style="background:${hexA(col, 0.14)};color:${col}"><i data-lucide="${CATS[c].icon}" class="h-4 w-4"></i></span>${CATS[c].mini}</button>`; }).join('');
  const freqChips = FREQ_PRESETS.map(([l, n, u]) => `<button type="button" class="fchip" data-action="f-freq" data-n="${n}" data-unit="${u}">${l}</button>`).join('');
  const dateChips = DATE_CHIPS.map(([l, v]) => `<button type="button" class="fchip ${v === 'done' ? 'border-emerald-500/40 text-emerald-700 dark:text-emerald-300' : ''}" data-action="f-date" data-value="${v}" ${v === 'done' ? 'title="La prochaine date = aujourd’hui + la fréquence, et l’historique note que c’est fait"' : ''}>${v === 'done' ? '<i data-lucide="check" class="h-3.5 w-3.5"></i>' : ''}${l}</button>`).join('');
  const assets = [...new Set([...state.items.map(i => i.asset).filter(Boolean), 'Voiture', 'Moto', 'Maison', 'Moi'])].sort((a, b) => a.localeCompare(b, 'fr'));
  const history = isEdit && it.history.length ? `<div><span class="label">Historique</span><ul class="flex flex-wrap gap-1.5">${it.history.slice(0, 10).map(h => `<li class="chip"><i data-lucide="check" class="h-3 w-3"></i>${fmtDate(h.date)}${h.value != null ? ' · ' + nfInt.format(h.value) + (meterUnit(it) ? ' ' + meterUnit(it) : '') : ''}${h.km ? ' · ' + nfInt.format(h.km) + ' km' : ''}</li>`).join('')}</ul></div>` : '';
  const archived = it.archived ? `<div class="flex items-center gap-3 rounded-2xl bg-slate-500/10 px-4 py-3 text-sm"><i data-lucide="archive" class="h-4 w-4 shrink-0"></i><span class="flex-1">Cet élément est archivé${it.lastDone ? ' depuis le ' + fmtDate(it.lastDone) : ''}.</span><button type="button" class="btn btn-soft px-3 py-1.5 text-xs" data-action="reactivate">Réactiver</button></div>` : '';
  const canDone = isEdit && !it.archived && !isQuietRenewal(it) && statusOf(it) !== 'expired';
  return `<div class="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="form-title">
    <div class="modal-backdrop absolute inset-0 bg-slate-950/60 backdrop-blur-sm" data-action="close-modal"></div>
    <form id="item-form" novalidate class="modal-panel relative flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-pop sm:rounded-3xl">
      <div class="flex items-center gap-3 border-b border-slate-200/80 px-5 py-4 dark:border-white/[0.07]">
        <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-600 text-on"><i data-lucide="${isEdit ? 'pencil' : 'zap'}" class="h-5 w-5"></i></span>
        <div class="min-w-0 flex-1"><h2 id="form-title" class="truncate text-lg font-bold">${isEdit ? esc(it.title) : 'Ajout rapide'}</h2><p class="truncate text-xs muted">${isEdit ? 'Ajuste la fréquence, la date ou les options.' : 'Catégorie → suggestion → Ajouter : c’est tout.'}</p></div>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Fermer"><i data-lucide="x" class="h-5 w-5"></i></button>
      </div>
      <div class="flex-1 space-y-5 overflow-y-auto px-5 py-5">
        ${archived}
        <${isEdit ? 'details' : 'div'}>${isEdit ? '<summary class="flex cursor-pointer select-none items-center gap-2 text-sm"><span class="label mb-0">Catégorie</span><span id="f-cat-now" class="font-semibold"></span><i data-lucide="chevron-down" class="chev ml-auto h-4 w-4 transition"></i></summary>' : '<span class="label">Catégorie</span>'}<div id="f-cats" class="grid grid-cols-4 gap-2 ${isEdit ? 'mt-3' : ''}">${catBtns}</div><input type="hidden" id="f-cat" /></${isEdit ? 'details' : 'div'}>
        <div id="f-tpl-wrap" class="hidden"><span class="label">Suggestions en un clic</span><div id="f-tpls" class="flex flex-wrap gap-1.5"></div></div>
        <div><label class="label" for="f-title">Titre</label><input id="f-title" class="input" maxlength="120" placeholder="Ex. Vidange, Ramonage, Assurance habitation…" autocomplete="off" /></div>
        <div>
          <span class="label">Fréquence</span>
          <div id="f-freqs" class="flex flex-wrap gap-1.5">${freqChips}</div>
          <div class="mt-2.5 flex flex-wrap items-center gap-2 text-sm"><span class="muted">Tous les</span><input id="f-n" type="number" min="1" max="99" class="input w-20 py-1.5 text-center" aria-label="Intervalle" /><select id="f-unit" class="input w-auto py-1.5" aria-label="Unité"><option value="day">jour(s)</option><option value="week">semaine(s)</option><option value="month">mois</option><option value="year">an(s)</option><option value="once">une seule fois</option></select></div>
        </div>
        <div class="grid gap-5 sm:grid-cols-2">
          <div><label class="label" for="f-date" id="f-date-label">Prochaine échéance</label><div class="flex gap-2"><input id="f-date" type="date" class="input min-w-0 flex-1" /><input id="f-time" type="time" class="input w-[6.5rem] shrink-0" aria-label="Heure (facultative)" title="Heure (facultative) : pour un rendez-vous" /></div><div class="mt-2 flex flex-wrap gap-1.5">${dateChips}</div></div>
          <div id="f-cost-wrap"><label class="label" for="f-cost">Prix</label><div class="flex gap-2"><div class="relative min-w-0 flex-1"><input id="f-cost" type="number" min="0" step="0.01" inputmode="decimal" class="input pr-8" placeholder="0" /><span class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm muted">€</span></div><select id="f-cp" class="input w-auto" aria-label="Période du prix"><option value="occurrence">par échéance</option><option value="month">par mois</option><option value="year">par an</option></select></div><p id="f-annual" class="mt-2 text-xs muted"></p></div>
        </div>
        <details class="rounded-2xl border border-slate-200/80 dark:border-white/[0.07]" ${isEdit ? 'open' : ''}>
          <summary class="flex cursor-pointer select-none items-center gap-2 px-4 py-3 text-sm font-semibold"><i data-lucide="sliders-horizontal" class="h-4 w-4"></i>Options avancées<i data-lucide="chevron-down" class="chev ml-auto h-4 w-4 transition"></i></summary>
          <div class="grid gap-4 border-t border-slate-200/80 px-4 py-4 dark:border-white/[0.07] sm:grid-cols-2">
            <div><label class="label" for="f-asset">Rattaché à</label><input id="f-asset" class="input" list="assets-list" maxlength="60" placeholder="Voiture, Moto, Maison, Moi…" /><datalist id="assets-list">${assets.map(a => `<option value="${esc(a)}"></option>`).join('')}</datalist></div>
            <div><label class="label" for="f-start" id="f-start-label">Date de début</label><input id="f-start" type="date" class="input" /></div>
            <div id="f-km-wrap"><label class="label" for="f-km">Ou tous les … km</label><input id="f-km" type="number" min="0" step="500" class="input" placeholder="15000" /></div>
            <div><span class="label">Après « Fait », recalculer depuis</span><div class="grid grid-cols-2 rounded-xl bg-slate-900/5 p-1 dark:bg-white/[0.05]"><button type="button" class="seg" data-action="f-anchor" data-value="done" title="Ex. vidange : +1 an à partir du jour où elle est faite">Le jour fait</button><button type="button" class="seg" data-action="f-anchor" data-value="due" title="Ex. impôts, assurance : la date anniversaire reste fixe">L’échéance</button></div><input type="hidden" id="f-anchor" /></div>
            <label class="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-slate-900/[0.03] px-3 py-2.5 dark:bg-white/[0.03] sm:col-span-2"><span><span class="block text-sm font-semibold">Reconduction tacite</span><span class="block text-xs muted">Prélèvement automatique : la date avance seule une fois passée.</span></span><input id="f-auto" type="checkbox" class="toggle" /></label>
            <div id="f-contract-wrap" class="grid gap-4 rounded-xl border border-slate-200/80 p-3 dark:border-white/[0.07] sm:col-span-2 sm:grid-cols-2">
              <p class="flex items-center gap-2 text-sm font-semibold sm:col-span-2"><i data-lucide="file-signature" class="h-4 w-4"></i>Contrat<span class="text-xs font-normal muted">· tout est facultatif</span></p>
              <div><label class="label" for="f-notice">Préavis de résiliation</label><div class="flex items-center gap-2 text-sm"><input id="f-notice" type="number" min="0" max="36" step="1" inputmode="numeric" class="input w-20 py-1.5 text-center" placeholder="0" /><span class="muted">mois avant l’échéance</span></div></div>
              <div><label class="label" for="f-commit">Fin d’engagement</label><input id="f-commit" type="date" class="input" /></div>
              <div><label class="label" for="f-ref">N° de contrat</label><input id="f-ref" class="input" maxlength="60" autocomplete="off" /></div>
              <div><label class="label" for="f-client">N° client</label><input id="f-client" class="input" maxlength="60" autocomplete="off" /></div>
              <div><label class="label" for="f-phone">Téléphone du service client</label><input id="f-phone" type="tel" class="input" maxlength="30" autocomplete="off" /></div>
              <div><label class="label" for="f-url">Lien de l’espace client</label><input id="f-url" type="url" class="input" maxlength="300" placeholder="https://…" autocomplete="off" /></div>
            </div>
            <div class="sm:col-span-2"><label class="label" for="f-notes">Notes</label><textarea id="f-notes" rows="2" maxlength="1000" class="input resize-y" placeholder="N° de contrat, garage, référence de pièce…"></textarea></div>
          </div>
        </details>
        ${history}
        ${isEdit ? `<div><span class="label">Pièces jointes</span><div id="f-files">${FILES.list(it)}</div></div>` : ''}
        <p id="f-error" class="hidden rounded-xl bg-red-500/10 px-3 py-2 text-sm font-medium text-red-600 dark:text-red-400" role="alert"></p>
      </div>
      <div class="flex items-center gap-2 border-t border-slate-200/80 px-5 py-4 dark:border-white/[0.07]">
        ${isEdit ? `<button type="button" class="btn btn-danger px-3" data-action="delete" aria-label="Supprimer"><i data-lucide="trash-2" class="h-4 w-4"></i><span class="hidden sm:inline">Supprimer</span></button>` : '<span class="hidden text-xs muted sm:inline">Astuce : touche <kbd class="kbd">N</kbd> pour ouvrir</span>'}
        ${canDone ? `<button type="button" class="btn-done py-2" data-action="form-done"><i data-lucide="${it.cat === 'garantie' ? 'archive' : 'check-check'}" class="h-4 w-4"></i>${it.cat === 'garantie' ? 'Archiver' : 'Marquer fait'}</button>` : ''}
        <div class="ml-auto flex gap-2"><button type="button" class="btn btn-soft hidden sm:inline-flex" data-action="close-modal">Annuler</button><button type="submit" class="btn btn-primary"><i data-lucide="check" class="h-4 w-4"></i>${isEdit ? 'Enregistrer' : 'Ajouter'}</button></div>
      </div>
    </form>
  </div>`;
}
function openForm(item = null, presetCat = null, preset = {}) {
  const isEdit = !!item, c = CATS[presetCat];
  const it = item || { title: '', cat: presetCat || '', freq: { n: 1, unit: preset.date || presetCat === 'garantie' ? 'once' : 'year' }, nextDate: preset.date || fmt(addPeriod(today(), 1, presetCat === 'garantie' ? 'year' : 'month')), cost: 0, costPeriod: c && c.recurring ? 'month' : 'occurrence', asset: preset.asset || '', notes: '', km: null, startDate: null, autoRenew: !!(c && c.recurring), anchor: c ? c.anchor : 'done', history: [], archived: false };
  formCtx = { id: isEdit ? item.id : null, doneToday: false };
  fEl('modal-root').innerHTML = formHTML(it, isEdit);
  fEl('f-title').value = it.title;
  fEl('f-unit').value = it.freq.unit;
  fEl('f-n').value = it.freq.unit === 'once' ? '' : it.freq.n;
  fEl('f-date').value = it.nextDate;
  fEl('f-time').value = it.time || '';
  fEl('f-cost').value = it.cost || '';
  fEl('f-cp').value = it.costPeriod;
  fEl('f-asset').value = it.asset || '';
  fEl('f-notes').value = it.notes || '';
  fEl('f-km').value = it.km || '';
  fEl('f-start').value = it.startDate || '';
  fEl('f-auto').checked = !!it.autoRenew;
  { const c = it.contract || normContract(); fEl('f-notice').value = c.notice || ''; fEl('f-commit').value = c.commitEnd || ''; fEl('f-ref').value = c.ref; fEl('f-client').value = c.client; fEl('f-phone').value = c.phone; fEl('f-url').value = c.url; }
  setAnchor(it.anchor);
  syncCat(it.cat, false);
  fEl('item-form').addEventListener('submit', submitForm);
  ['f-cost', 'f-cp', 'f-n', 'f-unit'].forEach(id => { fEl(id).addEventListener('input', () => { syncFreq(); syncCost(); }); fEl(id).addEventListener('change', () => { syncFreq(); syncCost(); }); });
  fEl('f-date').addEventListener('input', () => { formCtx.doneToday = false; $$('[data-action="f-date"]').forEach(b => b.classList.remove('on')); });
  document.body.style.overflow = 'hidden';
  icons();
  if ((isEdit || it.cat) && window.matchMedia('(pointer: fine)').matches) setTimeout(() => fEl('f-title') && fEl('f-title').focus({ preventScroll: true }), 60);
}
/* Fiche à lire d'une échéance : le formulaire ne s'ouvre qu'avec « Modifier » */
function ficheHTML(it) {
  const st = dispStatus(it), c = it.contract || {}, warranty = it.cat === 'garantie', can = !(it.archived || isQuietRenewal(it) || statusOf(it) === 'expired');
  const fact = (icon, label, v) => (v ? `<div class="flex items-start gap-3 py-2.5"><i data-lucide="${icon}" class="mt-0.5 h-4 w-4 shrink-0 muted"></i><dt class="w-28 shrink-0 text-sm muted">${label}</dt><dd class="min-w-0 flex-1 text-sm font-semibold [overflow-wrap:anywhere]">${v}</dd></div>` : '');
  const block = (title, h) => `<section class="mt-5"><h3 class="mb-2 text-[13px] font-bold muted">${title}</h3>${h}</section>`;
  const u = it.cat === 'compteur' ? meterUnit(it) : '';
  const hist = h => `<li class="flex items-baseline justify-between gap-3 py-2 text-sm"><span class="font-medium">${fmtDate(h.date)}</span><span class="tabular-nums muted">${[h.km && `${nfInt.format(h.km)} km`, h.value != null && `${nfInt.format(h.value)}${u ? ' ' + u : ''}`].filter(Boolean).join(' · ')}</span></li>`;
  const done = it.history, rows = a => `<ul class="divide-y divide-slate-200/70 dark:divide-white/[0.06]">${a.map(hist).join('')}</ul>`;
  const later = can && !warranty && !it.autoRenew;
  return `<div class="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="fiche-title">
    <div class="modal-backdrop absolute inset-0 bg-slate-950/60 backdrop-blur-sm" data-action="close-modal"></div>
    <div id="fiche" tabindex="-1" class="modal-panel relative flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl outline-none dark:border-white/10 dark:bg-pop sm:rounded-3xl">
      <div class="flex items-center gap-3 px-5 pb-3 pt-4">${catIcon(it.cat)}<div class="min-w-0 flex-1"><h2 id="fiche-title" class="text-lg font-bold leading-snug [overflow-wrap:anywhere]">${esc(it.title)}</h2><p class="truncate text-[13px] muted">${CATS[it.cat].short}${it.asset ? ` · ${esc(it.asset)}` : ''}</p></div><button type="button" class="icon-btn h-11 w-11" data-action="edit-form" data-id="${it.id}" aria-label="Modifier" title="Modifier"><i data-lucide="pencil" class="h-5 w-5"></i></button><button type="button" class="icon-btn -mr-2 h-11 w-11" data-action="close-modal" aria-label="Fermer"><i data-lucide="x" class="h-5 w-5"></i></button></div>
      <div class="min-h-0 flex-1 overflow-y-auto px-5 pb-5">
        <div class="rounded-2xl p-4 ring-1 ring-inset ${STATUS[st].pill}"><p class="text-xl font-extrabold leading-tight">${relLabel(it)}</p><p class="mt-1 text-sm font-semibold">${dateLabel(it)} : ${fmtWhen(it)}</p></div>
        ${trackLine(it)}${contractLine(it)}${tagVerify(it)}
        ${it.notes.trim() ? block('Notes', `<p class="whitespace-pre-line text-[15px] leading-relaxed [overflow-wrap:anywhere]">${esc(it.notes.trim())}</p>`) : ''}
        <dl class="mt-4 divide-y divide-slate-200/70 dark:divide-white/[0.06]">${fact('repeat-2', 'Rythme', `${freqLabel(it.freq)}${it.km ? ` ou ${nfInt.format(it.km)} km` : ''}`)}${fact('history', 'Dernière fois', it.lastDone ? fmtDate(it.lastDone) : '')}${fact('calendar', warranty ? 'Acheté le' : 'Depuis le', it.startDate ? fmtDate(it.startDate) : '')}${fact('wallet', 'Prix', it.cost ? costText(it) : '')}${fact('refresh-cw', 'Reconduction', it.autoRenew ? 'Automatique' : '')}${fact('calendar-x', 'Préavis', c.notice ? `${c.notice} mois` : '')}${fact('lock', 'Engagé jusqu’au', c.commitEnd ? fmtDate(c.commitEnd) : '')}</dl>
        ${done.length ? block('Déjà fait', rows(done.slice(0, 4)) + (done.length > 4 ? `<details><summary class="cursor-pointer py-2 text-sm font-semibold text-indigo-600 dark:text-indigo-300">Voir les plus anciens (${done.length - 4})</summary>${rows(done.slice(4, 40))}</details>` : '')) : ''}
        ${it.files.length || SYNC.on() ? block('Pièces jointes', `<div id="f-files">${FILES.list(it)}</div>`) : ''}
      </div>
      <div class="flex gap-2.5 border-t border-slate-200/80 px-5 py-4 dark:border-white/[0.07]" style="padding-bottom:max(1rem,env(safe-area-inset-bottom))">${later ? `<button type="button" class="btn btn-soft min-h-[48px] flex-1" data-action="postpone-menu" data-id="${it.id}" aria-haspopup="menu"><i data-lucide="calendar-clock" class="h-4 w-4"></i>Reporter</button>` : ''}${it.archived ? '<button type="button" class="btn btn-primary min-h-[48px] flex-1" data-action="reactivate"><i data-lucide="rotate-ccw" class="h-4 w-4"></i>Réactiver</button>' : can ? `<button type="button" class="btn btn-primary min-h-[48px] flex-[2]" data-action="form-done"><i data-lucide="${warranty ? 'archive' : 'check'}" class="h-5 w-5"></i>${warranty ? 'Archiver' : 'C’est fait'}</button>` : `<button type="button" class="btn btn-soft min-h-[48px] flex-1" data-action="edit-form" data-id="${it.id}"><i data-lucide="pencil" class="h-4 w-4"></i>Modifier</button>`}</div>
    </div></div>`;
}
function openFiche(it) {
  closePop();
  formCtx = { id: it.id, fiche: true };
  fEl('modal-root').innerHTML = ficheHTML(it);
  document.body.style.overflow = 'hidden';
  icons();
  fEl('fiche').focus({ preventScroll: true });
}
/* « Dentiste mardi 14h30 » → titre, date et heure. date vide si aucune n'est reconnue. */
const DAYS_FR = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MONTHS_FR = ['jan', 'fev', 'mar', 'avr', 'mai', 'juin', 'juil', 'aou', 'sep', 'oct', 'nov', 'dec'];
function parseQuick(text) {
  const T = today(), NUM = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, six: 6 };
  let t = ' ' + String(text).replace(/’/g, "'").replace(/\s+/g, ' ').trim() + ' ', date = null, time = '';
  // chaque motif commence par une espace et s'arrête avant la suivante ; f renvoie false quand ce n'en est pas un
  const take = (re, f) => { t = t.replace(re, (...m) => (f(...m.slice(1)) === false ? m[0] : '')); };
  const day = (y, m, d) => { const x = new Date(y, m, d); return x.getMonth() === m && x.getDate() === d ? x : null; };
  const set = x => { if (!x) return false; date = x; };
  const coming = (m, d, y) => { if (y) return day(y < 100 ? 2000 + y : y, m, d); const x = day(T.getFullYear(), m, d); return x && x < T ? day(T.getFullYear() + 1, m, d) : x; };
  take(/ (?:à |a |vers )?(\d{1,2}) ?(?:h|:) ?([0-5]\d)?(?= )/i, (h, m) => { if (+h > 23) return false; time = `${h.padStart(2, '0')}:${m || '00'}`; });
  if (!time) take(/ (?:à |a )?midi(?= )/i, () => { time = '12:00'; });
  take(/ (après-demain|apres-demain|demain|aujourd'hui|ce soir)(?= )/i, w => set(addDays(T, /^apr/i.test(w) ? 2 : /^dem/i.test(w) ? 1 : 0)));
  if (!date) take(/ dans (\d{1,2}|un|une|deux|trois|quatre|six) (jours?|semaines?|mois|ans?)(?= )/i, (n, u) => set(addPeriod(T, NUM[n.toLowerCase()] || +n, /^j/i.test(u) ? 'day' : /^s/i.test(u) ? 'week' : /^m/i.test(u) ? 'month' : 'year')));
  if (!date) take(/ (?:le )?(?:(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche) )?(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?(?= )/i, (d, m, y) => set(coming(+m - 1, +d, +y || 0)));
  if (!date) take(/ (?:le )?(?:(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche) )?(\d{1,2})(?:er)? (janvier|janv\.?|février|fevrier|févr?\.?|mars|avril|avr\.?|mai|juin|juillet|juil\.?|août|aout|septembre|sept\.?|octobre|oct\.?|novembre|nov\.?|décembre|decembre|déc\.?)(?: (\d{4}))?(?= )/i, (d, m, y) => { const k = norm(m); return set(coming(MONTHS_FR.findIndex(x => k.startsWith(x)), +d, +y || 0)); });
  if (!date) take(/ (?:le |ce )?(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)(?: prochain)?(?: (\d{1,2}))?(?= )/i, (w, d) => {
    const n = (DAYS_FR.indexOf(w.toLowerCase()) - T.getDay() + 7) % 7 || 7;
    if (!d) return set(addDays(T, n));
    const x = day(T.getFullYear(), T.getMonth(), +d); return set(x && x >= T ? x : day(T.getFullYear(), T.getMonth() + 1, +d));
  });
  if (!date) take(/ le (\d{1,2})(?:er)?(?= )/i, d => { const x = day(T.getFullYear(), T.getMonth(), +d); return set(x && x >= T ? x : day(T.getFullYear(), T.getMonth() + 1, +d)); });
  if (!date && time) date = T; // une heure seule : aujourd'hui
  const title = t.trim().replace(/(?: (?:le|à|a|vers|pour|ce))+$/i, '').replace(/[\s,;:-]+$/, '').trim();
  return { title: cap(title), date: date ? fmt(date) : '', time };
}
const guessCat = t => { const k = norm(t); return /dentiste|medecin|docteur|\bdr\b|kine|ophtalmo|vaccin|dermato|osteo|psy|hopital|clinique|sang|ordonnance|radio|irm|sage-femme|gyneco/.test(k) ? 'sante' : /voiture|garage|controle technique|vidange|pneu|\bmoto\b|carrosserie/.test(k) ? 'vehicule' : /plombier|chaudiere|ramonage|electricien|livraison|travaux|menage|serrurier/.test(k) ? 'logement' : 'admin'; };
function setOnce() { const b = $('#f-freqs [data-unit="once"]'); if (b) b.click(); }
/* Case « Ajouter » : chaque ligne écrite devient un rendez-vous, des courses, une idée, une note ou une pesée.
   Tout se devine ici, sur l'appareil, par des règles en français : rien ne part sur internet. */
const QUICK = { // libellé, image, message une fois ajouté
  rdv: ['Rendez-vous', '📅', 'Rendez-vous noté'], shopping: ['Courses', '🛒', 'Ajouté aux courses'], ideas: ['Idée de sortie', '💡', 'Idée de sortie notée'],
  mkTodo: ['Minitaku', '🏪', 'Ajouté à Minitaku'], notes: ['Note', '📝', 'Note créée'], poids: ['Pesée', '⚖️', 'Pesée notée'], habits: ['Habitude', '🔥', 'Habitude ajoutée'],
};
const SMART_PRE = [ // le mot de tête choisit la place et disparaît ; « acheter » cède devant une date (« Acheter un cadeau samedi »)
  [/^(?:courses?|liste de courses|[àa] acheter)\s*:\s*/i, 'shopping'],
  [/^(?:id[ée]es? de sortie|id[ée]es?\s*:|sortie\s*:)\s*:?\s*/i, 'ideas'],
  [/^minitaku\b\s*:?\s*/i, 'mkTodo'],
  [/^(?:note|noter|[àa] noter)\s*:?\s+|^carnet\s*:\s*/i, 'notes'],
  [/^(?:rdv|rendez-vous)\s*:\s*/i, 'rdv'],
  [/^(?:nouvelle )?habitude\s*:?\s+/i, 'habits'],
  [/^acheter\s*:?\s+(?:(?:du|des|de la|le|la|les|un|une)\s+|(?:de l|d|l)['’])?/i, 'shopping', true],
];
const SMART_KG = /^(je p[eè]se|poids|pes[ée]e)?\s*:?\s*(\d{2,3}(?:[.,]\d{1,2})?)\s*(kg|kilos?)?$/i;
const SMART_IDEA = /\b(?:musee|expo|exposition|resto|restaurant|randonnee|rando|cinema|cine|concert|spectacle|theatre|balade|escape game|bowling|zoo|visiter|aller voir|festival|brocante|marche de noel)\b/;
const SMART_N = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, douze: 12 };
/* « tous les 6 mois », « chaque année », « tous les mardis », « annuel » : le rythme, retiré du texte */
function smartFreq(t) {
  let freq = null; const got = f => { freq = f; return ' '; };
  t = t.replace(/ (?:tous les|toutes les|chaque|une fois par)(?: (\d{1,2}|une?|deux|trois|quatre|cinq|six|douze))? (jours?|semaines?|mois|ans?|années?)(?= )/i, (m, n, u) => got({ n: SMART_N[(n || '').toLowerCase()] || +n || 1, unit: /^j/i.test(u) ? 'day' : /^s/i.test(u) ? 'week' : /^m/i.test(u) ? 'month' : 'year' }));
  if (!freq) t = t.replace(/ (?:tous les|chaque) (lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)s?(?= )/i, (m, d) => { freq = { n: 1, unit: 'week' }; return ` ${d} `; });
  if (!freq) t = t.replace(/ (annuel|mensuel|trimestriel|semestriel|hebdomadaire|hebdo)(?:le)?s?(?= )/i, (m, a) => got({ n: /^tri/i.test(a) ? 3 : /^sem/i.test(a) ? 6 : 1, unit: /^an/i.test(a) ? 'year' : /^h/i.test(a) ? 'week' : 'month' }));
  return { t, freq };
}
/* Une ligne → sa place (kind) ; force = la place choisie à la main dans l'aperçu */
function smartLine(line, force = '') {
  const raw = String(line ?? '').replace(/\s+/g, ' ').trim().slice(0, 300);
  const pre = SMART_PRE.find(p => p[0].test(raw)), strong = pre && !pre[2], body = pre ? cap(raw.replace(pre[0], '').trim()) : raw;
  const { t, freq } = smartFreq(' ' + (strong ? body : raw) + ' '), q = parseQuick(t), w = SMART_KG.exec(raw);
  const v = w && (w[1] || w[3]) ? parseFloat(w[2].replace(',', '.')) : 0, kg = v >= 30 && v <= 250 ? w[2].replace('.', ',') : '';
  const auto = strong ? pre[1] : kg ? 'poids' : freq || q.date ? 'rdv' : /\bminitaku\b/i.test(raw) ? 'mkTodo' : pre ? pre[1] : LIFE.shoppingLine(raw) ? 'shopping' : SMART_IDEA.test(norm(raw)) ? 'ideas' : 'notes';
  return { raw, kind: QUICK[force] && (force !== 'poids' || kg) ? force : auto, auto, kg, freq, date: q.date, time: q.time, title: q.title || cap(body), text: body };
}
const smartParse = (text, over = new Map()) => String(text ?? '').split(/\r?\n/).map(l => l.replace(/\s+/g, ' ').trim().slice(0, 300)).filter(Boolean).slice(0, 30).map(l => smartLine(l, over.get(l)));
/* Ce que le hub a compris, en texte simple (aperçu et message) */
function smartText(e) {
  const when = d => { const x = parse(d); return cap(dfDayLong.format(x)) + (x.getFullYear() !== today().getFullYear() ? ' ' + x.getFullYear() : ''); };
  if (e.kind === 'rdv') return [e.title, e.date ? when(e.date) + (e.time ? ` à ${hourText(e.time)}` : '') : 'date à choisir', e.freq ? freqLabel(e.freq).toLowerCase() : ''].filter(Boolean).join(' · ');
  if (e.kind === 'shopping') return LIFE.splitArticles(e.text).map(x => { const a = LIFE.parseArticle(x); return a.q ? `${a.t} (${a.q})` : a.t; }).join(', ');
  if (e.kind === 'poids') return `${e.kg} kg aujourd’hui`;
  if (e.kind === 'habits') { const h = HABITS.read(e.text); return `${h.t} · ${HABITS.daysText(h.j)}`; }
  if ((e.kind === 'ideas' || e.kind === 'mkTodo') && e.date) return `${e.title} · ${when(e.date)}`;
  return e.text;
}
/* Range chaque ligne à sa place ; un rendez-vous sans jour est laissé de côté. Renvoie ce qui a été ajouté et de quoi l'annuler. */
function smartApply(list) {
  const shop = JSON.stringify(state.life.shopping), ids = new Set(), done = [], l = state.life;
  for (const e of list) {
    const id = uid();
    if (e.kind === 'rdv') { if (!e.date) continue; const it = normalize({ title: e.title, cat: guessCat(e.title), freq: e.freq || { n: 0, unit: 'once' }, nextDate: e.date, time: e.time, createdAt: Date.now() }); if (!it) continue; state.items.push(it); ids.add(it.id); }
    else if (e.kind === 'shopping') { if (!LIFE.addArticles(e.text).some(Boolean)) continue; }
    else if (e.kind === 'ideas' || e.kind === 'mkTodo') l[e.kind].push({ id, t: e.date ? e.title : e.text, d: e.date, done: false });
    else if (e.kind === 'notes') l.notes.unshift({ id, title: e.text.length > 120 ? e.text.slice(0, 80).trim() + '…' : e.text, body: e.text.length > 120 ? e.text : '', kind: '', who: [] });
    else if (e.kind === 'habits') { const h = HABITS.read(e.text); l.habits.push({ ...HABITS.make(h.t, h.j), id }); }
    else if (e.kind === 'poids' && e.kg) l.poids.push({ id, d: fmt(today()), kg: e.kg, cm: '' });
    else continue;
    ids.add(id); done.push(e);
  }
  return { done, undo: () => { state.items = state.items.filter(x => !ids.has(x.id)); for (const k of ['ideas', 'mkTodo', 'notes', 'poids', 'habits']) state.life[k] = state.life[k].filter(x => !ids.has(x.id)); state.life.shopping = JSON.parse(shop); save(); renderAll(); } };
}
let quickOver = new Map(); // places choisies à la main, par ligne
const FINE = () => window.matchMedia('(pointer: fine)').matches;
function quickPreview() {
  const box = fEl('quick-preview'); if (!box) return;
  const list = smartParse(fEl('quick-text').value, quickOver), opts = e => Object.entries(QUICK).filter(([k]) => k !== 'poids' || e.kg).map(([k, q]) => `<option value="${k}"${k === e.kind ? ' selected' : ''}>${k === 'rdv' && e.freq ? 'Échéance' : q[0]}</option>`).join('');
  // l'étiquette cache un vrai menu déroulant (transparent, posé dessus) : petit à l'œil, 16 px pour le téléphone
  box.innerHTML = list.map((e, i) => `<li class="flex items-center gap-2.5 rounded-xl bg-slate-900/[0.04] p-2 dark:bg-white/[0.05]"><label class="relative inline-flex shrink-0 items-center gap-1 rounded-lg bg-carte px-2 py-1 text-xs font-semibold shadow-sm ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-indigo-500 dark:ring-white/10"><span aria-hidden="true">${QUICK[e.kind][1]}</span>${e.kind === 'rdv' && e.freq ? 'Échéance' : QUICK[e.kind][0]}<span class="muted" aria-hidden="true">▾</span><select class="absolute inset-0 h-full w-full cursor-pointer opacity-0" data-quick-line="${i}" aria-label="Où ranger « ${esc(e.raw.slice(0, 40))} »">${opts(e)}</select></label><span class="line-clamp-2 min-w-0 flex-1 text-sm leading-snug [overflow-wrap:anywhere] ${e.kind === 'rdv' && !e.date ? 'text-amber-600 dark:text-amber-300' : ''}">${esc(smartText(e))}</span></li>`).join('');
  fEl('quick-go').lastElementChild.textContent = list.length > 1 ? `Tout ajouter (${list.length})` : 'Ajouter';
  fEl('quick-hint').textContent = !list.length ? `Une chose par ligne${FINE() ? ' (Maj + Entrée)' : ''} : rendez-vous, courses, idée, note, pesée, habitude… Le hub range tout seul.` : list.some(e => e.kind === 'rdv' && !e.date) ? 'Sans jour reconnu, la fiche complète s’ouvrira pour choisir la date.' : 'Pas la bonne place ? Change-la dans la liste.';
}
function quickSubmit() {
  const f = fEl('quick-text'), list = smartParse(f.value, quickOver); if (!list.length) { f.focus(); return; }
  const later = list.filter(e => e.kind === 'rdv' && !e.date);
  if (later.length > 1) { fEl('quick-hint').textContent = `${later.length} rendez-vous sans jour : ajoute un jour à chacun (« mardi », « le 12 »…).`; f.focus(); return; }
  const r = smartApply(list.filter(e => e !== later[0])), n = r.done.length, count = {};
  r.done.forEach(e => { const k = e.kind === 'rdv' && e.freq ? 'Échéance' : QUICK[e.kind][0]; count[k] = (count[k] || 0) + 1; });
  if (n) { save(); renderAll(); toast(n === 1 ? (r.done[0].kind === 'rdv' && r.done[0].freq ? 'Échéance ajoutée' : QUICK[r.done[0].kind][2]) : `${n} ajouts`, n === 1 ? smartText(r.done[0]) : Object.entries(count).map(([k, c]) => k + (c > 1 ? ` ×${c}` : '')).join(' · '), r.undo); }
  if (later[0]) { const e = later[0]; openForm(null, guessCat(e.title)); fEl('f-title').value = e.title; if (e.time) fEl('f-time').value = e.time; if (e.freq) setFreq(e.freq.n, e.freq.unit); else setOnce(); return; }
  f.value = ''; quickOver.clear(); quickPreview(); f.focus();
}
/* Feuille « Ajouter » (le « + » du téléphone, le bouton flottant ou la touche A sur l'ordinateur) */
function openQuick(text = '') {
  formCtx = { quick: true };
  fEl('modal-root').innerHTML = `<div class="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="quick-title">
    <div class="modal-backdrop absolute inset-0 bg-slate-950/60 backdrop-blur-sm" data-action="close-modal"></div>
    <div class="modal-panel relative w-full max-w-md overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-pop sm:rounded-3xl">
      <div class="flex items-center px-5 pt-4"><h2 id="quick-title" class="flex-1 text-lg font-bold">Ajouter</h2><button type="button" class="icon-btn -mr-2" data-action="close-modal" aria-label="Fermer"><i data-lucide="x" class="h-5 w-5"></i></button></div>
      <form id="quick-form" novalidate class="space-y-3 px-5 pt-2" style="padding-bottom:max(1.25rem,env(safe-area-inset-bottom))">
        <textarea id="quick-text" rows="3" maxlength="3000" class="input w-full resize-none leading-relaxed" autocomplete="off" enterkeyhint="enter" aria-label="Ce que tu veux ajouter" aria-describedby="quick-hint" placeholder="Dentiste mardi 14h30&#10;Lait, pain, piles&#10;Idée : musée d’Orsay"></textarea>
        <p id="quick-hint" class="text-xs muted"></p>
        <ul id="quick-preview" class="max-h-[38dvh] space-y-1.5 overflow-y-auto empty:hidden" aria-label="Ce que le hub a compris" aria-live="polite"></ul>
        <div class="flex gap-2.5"><button type="button" class="btn btn-soft min-h-[48px] flex-1" data-action="quick-item"><i data-lucide="calendar-plus" class="h-4 w-4"></i>Fiche complète</button><button type="submit" id="quick-go" class="btn btn-primary min-h-[48px] flex-[1.4]"><i data-lucide="plus" class="h-5 w-5"></i><span>Ajouter</span></button></div>
      </form>
    </div></div>`;
  const f = fEl('quick-text'); f.value = String(text).slice(0, 3000); quickOver = new Map();
  fEl('quick-form').addEventListener('submit', e => { e.preventDefault(); quickSubmit(); });
  f.addEventListener('input', quickPreview);
  // Entrée valide sur l'ordinateur (Maj + Entrée : une autre ligne) ; sur le téléphone, Entrée passe à la ligne
  f.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && (e.ctrlKey || e.metaKey || (!e.shiftKey && FINE()))) { e.preventDefault(); quickSubmit(); } });
  fEl('quick-preview').addEventListener('change', e => { const s = e.target.closest('[data-quick-line]'), l = s && smartParse(f.value)[+s.dataset.quickLine]; if (!l) return; quickOver.set(l.raw, s.value); quickPreview(); });
  quickPreview(); icons();
  if (FINE()) setTimeout(() => f.focus({ preventScroll: true }), 60);
}
/* Texte ou lien partagé vers le hub : le service worker l'a déposé dans un cache local, il ne passe jamais par internet */
async function takeShared() {
  try {
    const c = await caches.open('lifehomehub-partage'), r = await c.match('partage'); if (!r) return;
    const t = (await r.text()).trim(); await c.delete('partage'); if (!t) return;
    openQuick(t);
  } catch (e) { console.warn('Partage illisible', e); }
}
/* Balayage au doigt d'une échéance : vers la droite « Fait », vers la gauche « Reporter » */
(function swipe() {
  const box = fEl('view'), MIN = 72; let g = null;
  const reset = () => { if (!g) return; g.el.classList.remove('swiping'); g.el.style.transform = ''; if (g.hint) g.hint.remove(); g = null; };
  box.addEventListener('touchstart', e => {
    reset();
    const el = e.touches.length === 1 && e.target.closest('[data-swipe]');
    if (el && !e.target.closest('input, select, textarea, .no-scrollbar')) g = { el, x: e.touches[0].clientX, y: e.touches[0].clientY, dx: 0, on: false };
  }, { passive: true });
  box.addEventListener('touchmove', e => {
    if (!g) return;
    const dx = e.touches[0].clientX - g.x, dy = e.touches[0].clientY - g.y;
    if (!g.on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { g = null; return; }
      if (Math.abs(dx) < 14 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      g.on = true; closePop(); g.el.classList.add('swiping');
    }
    if (e.cancelable) e.preventDefault();
    const want = dx > 0 ? 'done' : 'postpone-menu', btn = g.el.querySelector(`[data-action="${want}"]`);
    g.dx = btn ? Math.max(-120, Math.min(120, dx)) : 0; g.btn = btn;
    g.el.style.transform = `translateX(${g.dx}px)`;
    if (g.hint && g.hint.dataset.w !== want) { g.hint.remove(); g.hint = null; }
    if (btn && !g.hint) {
      const r = document.createElement('div'); r.className = 'swipe-hint'; r.dataset.w = want; r.textContent = dx > 0 ? '✓ Fait' : 'Reporter';
      r.style.cssText = dx > 0 ? 'right:100%;color:#10b981' : 'left:100%;color:#f59e0b';
      g.el.appendChild(r); g.hint = r;
    }
    if (g.hint) g.hint.classList.toggle('ready', Math.abs(g.dx) >= MIN);
  }, { passive: false });
  box.addEventListener('touchend', () => {
    if (!g) return;
    const btn = g.on && Math.abs(g.dx) >= MIN ? g.btn : null;
    reset();
    if (btn) btn.click();
  });
  box.addEventListener('touchcancel', reset);
})();
function closeModal() { fEl('modal-root').innerHTML = ''; formCtx = null; document.body.style.overflow = ''; }
function syncCat(cat, applyDefaults) {
  fEl('f-cat').value = cat || '';
  $$('#f-cats [data-value]').forEach(b => { const on = b.dataset.value === cat; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  if (fEl('f-cat-now')) fEl('f-cat-now').textContent = cat ? CATS[cat].label : '';
  const wrap = fEl('f-tpl-wrap');
  if (cat && TEMPLATES[cat] && !(formCtx && formCtx.id)) { // suggestions : seulement à l'ajout
    wrap.classList.remove('hidden');
    fEl('f-tpls').innerHTML = TEMPLATES[cat].map((t, i) => `<button type="button" class="fchip" data-action="tpl" data-index="${i}">${esc(t.t)}${t.c ? `<span class="opacity-60">${eur(t.c)}${t.cp === 'month' ? '/m' : t.cp === 'year' ? '/an' : ''}</span>` : ''}</button>`).join('');
  } else wrap.classList.add('hidden');
  fEl('f-km-wrap').classList.toggle('hidden', cat !== 'vehicule');
  ['f-contract-wrap', 'f-cost-wrap'].forEach(id => fEl(id).classList.toggle('hidden', !isContract(cat)));
  fEl('f-start-label').textContent = cat === 'garantie' ? 'Date d’achat' : 'Date de début (facultatif)';
  fEl('f-date-label').textContent = cat ? dateLabel({ cat }) : 'Prochaine échéance';
  if (applyDefaults && cat) {
    const c = CATS[cat];
    fEl('f-cp').value = c.recurring ? 'month' : 'occurrence';
    fEl('f-auto').checked = !!c.recurring;
    setAnchor(c.anchor);
    if (cat === 'garantie') setFreq(0, 'once');
    else if (fEl('f-unit').value === 'once') setFreq(1, 'year');
  }
  fEl('f-error').classList.add('hidden');
  syncFreq(); syncCost();
}
function setFreq(n, unit) { fEl('f-unit').value = unit; fEl('f-n').value = unit === 'once' ? '' : n; syncFreq(); syncCost(); }
function syncFreq() {
  const unit = fEl('f-unit').value, once = unit === 'once';
  if (!once && !(parseInt(fEl('f-n').value) > 0)) fEl('f-n').value = 1;
  const n = parseInt(fEl('f-n').value) || 1;
  fEl('f-n').disabled = once;
  fEl('f-cp').disabled = once;
  if (once) fEl('f-cp').value = 'occurrence';
  $$('#f-freqs [data-unit]').forEach(b => b.classList.toggle('on', b.dataset.unit === unit && (once || +b.dataset.n === n)));
}
function syncCost() {
  const unit = fEl('f-unit').value, n = parseInt(fEl('f-n').value) || 1, c = parseFloat(fEl('f-cost').value) || 0, cp = fEl('f-cp').value;
  const a = annualCost({ freq: { n, unit }, cost: c, costPeriod: cp, archived: false });
  fEl('f-annual').textContent = !c ? 'Laisse vide si c’est gratuit.' : unit === 'once' ? 'Payé une seule fois.' : `≈ ${eur0(a)} par an · ${eur(Math.round((a / 12) * 100) / 100)} par mois`;
}
function setAnchor(v) {
  fEl('f-anchor').value = v;
  $$('[data-action="f-anchor"]').forEach(b => b.classList.toggle('on', b.dataset.value === v));
}
function applyTemplate(i, el) {
  const cat = fEl('f-cat').value, t = TEMPLATES[cat] && TEMPLATES[cat][i];
  if (!t) return;
  fEl('f-title').value = t.t;
  setFreq(t.f[0], t.f[1]);
  fEl('f-cost').value = t.c || '';
  fEl('f-cp').value = t.f[1] === 'once' ? 'occurrence' : (t.cp || 'occurrence');
  fEl('f-auto').checked = !!t.auto;
  setAnchor(t.anchor || CATS[cat].anchor);
  fEl('f-km').value = t.km || '';
  syncFreq(); syncCost();
  $$('#f-tpls [data-index]').forEach(b => b.classList.toggle('on', b === el));
  fEl('f-error').classList.add('hidden');
}
function applyDateChip(el) {
  const T = today(), v = el.dataset.value;
  let d;
  if (v === 'done') {
    const unit = fEl('f-unit').value, n = parseInt(fEl('f-n').value) || 1;
    d = unit === 'once' ? T : addPeriod(T, n, unit);
    formCtx.doneToday = true;
  } else {
    formCtx.doneToday = false;
    d = v === '0' ? T : addPeriod(T, parseInt(v), v.endsWith('m') ? 'month' : 'year');
  }
  fEl('f-date').value = fmt(d);
  $$('[data-action="f-date"]').forEach(b => b.classList.toggle('on', b === el));
}
/* Nouveau tarif : le journal garde l'ancien (daté du jour de création s'il manquait) puis le nouveau */
function logPrice(it, c) {
  const d = fmt(today());
  if (!it.prices.length && it.cost) it.prices.push({ d: fmt(new Date(it.createdAt || Date.now())), c: it.cost });
  const last = it.prices[it.prices.length - 1];
  if (last && last.d === d) last.c = c; else it.prices.push({ d, c });
  it.prices = it.prices.slice(-20);
}
function submitForm(e) {
  e.preventDefault();
  const err = msg => { const p = fEl('f-error'); p.textContent = msg; p.classList.remove('hidden'); };
  const cat = fEl('f-cat').value, title = fEl('f-title').value.trim(), unit = fEl('f-unit').value, date = fEl('f-date').value;
  if (!cat) { err('Choisis une catégorie.'); const g = fEl('f-cats'); g.classList.remove('shake'); void g.offsetWidth; g.classList.add('shake'); return; }
  if (!title) { err('Donne un titre à cet élément.'); fEl('f-title').focus(); return; }
  if (!ISO.test(date)) { err('Indique la prochaine date.'); fEl('f-date').focus(); return; }
  const data = {
    title: title.slice(0, 120), cat,
    freq: { n: unit === 'once' ? 0 : Math.max(1, Math.min(99, parseInt(fEl('f-n').value) || 1)), unit },
    nextDate: date,
    time: fEl('f-time').value.slice(0, 5),
    cost: isContract(cat) ? Math.max(0, parseFloat(fEl('f-cost').value) || 0) : 0,
    costPeriod: unit === 'once' ? 'occurrence' : fEl('f-cp').value,
    asset: fEl('f-asset').value.trim().slice(0, 60),
    notes: fEl('f-notes').value.trim().slice(0, 1000),
    km: cat === 'vehicule' ? (parseInt(fEl('f-km').value) || null) : null,
    startDate: fEl('f-start').value || null,
    autoRenew: fEl('f-auto').checked && unit !== 'once',
    anchor: fEl('f-anchor').value || CATS[cat].anchor,
    contract: isContract(cat) ? normContract({ notice: fEl('f-notice').value, commitEnd: fEl('f-commit').value, ref: fEl('f-ref').value, client: fEl('f-client').value, phone: fEl('f-phone').value, url: fEl('f-url').value }) : null,
    verify: false,
  };
  const isNew = !formCtx.id;
  let it;
  if (isNew) { it = normalize({ ...data, createdAt: Date.now(), prices: data.cost ? [{ d: fmt(today()), c: data.cost }] : [] }); state.items.push(it); }
  else {
    it = getItem(formCtx.id); if (!it) return closeModal();
    if (data.cost !== it.cost && data.costPeriod === it.costPeriod) logPrice(it, data.cost);
    else if (data.costPeriod !== it.costPeriod) it.prices = data.cost ? [{ d: fmt(today()), c: data.cost }] : [];
    if (!isContract(cat)) it.prices = [];
    if (data.nextDate !== it.nextDate) it.shiftedFrom = null;
    Object.assign(it, data);
  }
  if (formCtx.doneToday) {
    const ts = fmt(today());
    it.lastDone = ts;
    if (!it.history.some(h => h.date === ts)) it.history.unshift({ date: ts });
  }
  rollAuto(); save(); closeModal(); renderAll();
  toast(isNew ? 'Ajouté au hub' : 'Modifications enregistrées', `${it.title} · ${dateLabel(it)} : ${fmtWhen(it)}`);
}
