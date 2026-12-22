/* Life & Home Hub : Vues, Recherche dans la vie perso et le carnet, Rappels, Graphiques. Chargé par life-home-hub.html, dans l'ordre des fichiers js/. */
'use strict';

/* ============================================================
   Vues
   ============================================================ */
function viewOverview() {
  if (!state.items.length) return `<section class="card grid place-items-center px-6 py-16 text-center">
    <span class="grid h-14 w-14 place-items-center rounded-2xl bg-indigo-600 text-on shadow-lg shadow-indigo-600/30"><i data-lucide="house" class="h-7 w-7"></i></span>
    <h2 class="mt-5 text-xl font-extrabold">Ton hub est vide</h2>
    <p class="mt-1 max-w-md text-sm muted">Ajoute ta première échéance (contrôle technique, assurance, ramonage…) ou laisse le questionnaire les créer pour toi.</p>
    <div class="mt-6 flex flex-wrap justify-center gap-2"><button type="button" class="btn btn-primary" data-action="nav" data-view="questionnaire"><i data-lucide="clipboard-list" class="h-4 w-4"></i>Remplir le questionnaire</button><button type="button" class="btn btn-soft" data-action="add"><i data-lucide="plus" class="h-4 w-4"></i>Ajouter un élément</button></div>
  </section>`;

  const T = today();
  const live = liveItems();
  const late = live.filter(i => statusOf(i) === 'late');
  const week = live.filter(isUrgent).sort(byDate);
  const reminders = live.filter(isReminder);
  const monthLeft = reminders.filter(i => { const d = parse(i.nextDate); return d >= T && d.getMonth() === T.getMonth() && d.getFullYear() === T.getFullYear(); });
  const soon = live.filter(i => statusOf(i) === 'soon').sort(byDate);
  const okPct = live.length ? Math.round((100 * live.filter(i => statusOf(i) !== 'late').length) / live.length) : 100;
  const h = new Date().getHours();
  const hello = h >= 18 || h < 5 ? 'Bonsoir' : 'Bonjour';
  const nextWeek = week.length - late.length;
  let sentence;
  if (late.length) sentence = `<strong class="text-red-600 dark:text-red-400">${late.length} action${pl(late.length)} en retard</strong>${nextWeek ? ` et <strong class="text-orange-700 dark:text-orange-400">${nextWeek} à faire</strong> d’ici ${state.settings.urgentDays} jours` : ''}. On s’y met ?`;
  else if (week.length) sentence = `<strong class="text-orange-700 dark:text-orange-400">${week.length} action${pl(week.length)}</strong> à faire cette semaine, rien en retard.`;
  else sentence = 'Rien d’urgent cette semaine : tout est sous contrôle.';

  const deals = live.filter(i => isContract(i.cat)), renew = deals.filter(i => periodDays(i.freq) >= 90).sort(byDate)[0];

  return `${backupBanner()}${qBanner()}
  <section class="card relative mb-4 overflow-hidden p-4 sm:mb-6 sm:p-7">
    <div class="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-gradient-to-br from-indigo-500/30 via-violet-500/20 to-transparent blur-2xl"></div>
    <div class="relative flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div class="max-w-2xl">
        <p class="text-sm font-medium muted">${cap(dfLong.format(T))}</p>
        <h2 class="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">${hello} 👋</h2>
        <p class="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">${sentence}</p>
      </div>
      <div class="w-full md:w-72">
        <div class="flex items-baseline justify-between text-xs font-semibold"><span class="muted">Éléments à jour</span><span class="text-base font-extrabold tabular-nums">${okPct} %</span></div>
        <div class="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-900/5 dark:bg-white/10"><div class="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400" style="width:${okPct}%"></div></div>
        <p class="mt-2 text-xs muted">${live.length} élément${pl(live.length)} suivi${pl(live.length)}</p>
      </div>
    </div>
  </section>

  <div class="mb-5 grid grid-cols-2 gap-3 sm:mb-6 sm:gap-4 xl:grid-cols-4">
    ${kpi({ icon: 'triangle-alert', label: 'Actions en retard', value: late.length, sub: late.length ? 'À traiter en priorité' : 'Aucun retard, bravo !', tone: late.length ? 'red' : 'emerald', attrs: 'data-action="goto" data-view="all" data-status="urgent"' })}
    ${kpi({ icon: 'calendar-check', label: `Encore en ${dfMonthOnly.format(T)}`, value: monthLeft.length, sub: monthLeft.length ? `échéance${pl(monthLeft.length)} d’ici la fin du mois` : 'Plus rien ce mois-ci', tone: 'amber', attrs: 'data-action="nav" data-view="timeline"' })}
    ${kpi({ icon: 'hourglass', label: 'Bientôt', value: soon.length, sub: `dans les ${state.settings.soonDays} prochains jours`, tone: 'indigo', attrs: 'data-action="goto" data-view="all" data-status="soon"' })}
    ${kpi({ icon: 'shield-check', label: 'Contrats suivis', value: deals.length, sub: renew ? `Prochaine reconduction : ${fmtDate(renew.nextDate)}` : 'Aucune reconduction prévue', tone: 'violet', attrs: 'data-action="nav" data-view="contrats"' })}
  </div>

  ${LIFE.overviewCard()}

  <div class="mb-6 grid gap-4 xl:grid-cols-3">
    <section class="card p-5 xl:col-span-2">
      ${panelHead('flame', 'orange', 'À faire cette semaine', `En retard ou dans moins de ${state.settings.urgentDays} jours`, week.length ? linkBtn('data-action="goto" data-view="all" data-status="urgent"', 'Tout voir') : '')}
      ${week.length ? `<ul class="-mx-2 space-y-0.5">${week.slice(0, 8).map(i => rowItem(i)).join('')}</ul>${week.length > 8 ? `<p class="mt-2 text-center text-xs muted">+ ${week.length - 8} autre${pl(week.length - 8)}</p>` : ''}` : smallEmpty('party-popper', 'Rien à faire cette semaine', 'Profites-en, tout est à jour.')}
    </section>
    <section class="card p-5">
      ${panelHead('hourglass', 'amber', 'Bientôt', `Dans les ${state.settings.soonDays} prochains jours`, soon.length ? linkBtn('data-action="goto" data-view="all" data-status="soon"', 'Tout voir') : '')}
      ${soon.length ? `<ul class="-mx-2 space-y-0.5">${soon.slice(0, 6).map(i => rowItem(i, { cost: false })).join('')}</ul>${soon.length > 6 ? `<p class="mt-2 text-center text-xs muted">+ ${soon.length - 6} autre${pl(soon.length - 6)}</p>` : ''}` : smallEmpty('calendar-check', 'Rien de prévu ce mois-ci', 'Les prochaines échéances sont plus loin.')}
    </section>
  </div>`;
}

/* Rappel d'export : les données n'existent que dans ce navigateur */
function backupBanner() {
  const af = AUTOFILE.status();
  if (af === 'paused' || af === 'error') return `<section class="card mb-6 flex flex-col gap-4 border-amber-500/30 bg-amber-500/[0.06] p-5 sm:flex-row sm:items-center">
    <span class="grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${TONES.amber}"><i data-lucide="hard-drive" class="h-5 w-5"></i></span>
    <div class="min-w-0 flex-1"><h2 class="font-bold">Sauvegarde automatique en pause</h2><p class="text-sm muted">Le hub n’a pas pu écrire dans ta sauvegarde${AUTOFILE.info().name ? ` « ${esc(AUTOFILE.info().name)} »` : ''}. Un clic suffit pour lui redonner l’accès.</p></div>
    <div class="flex shrink-0 gap-2"><button type="button" class="btn btn-primary" data-action="autofile-resume"><i data-lucide="play" class="h-4 w-4"></i>Reprendre</button></div></section>`;
  if (af === 'on' || SYNC.on()) return '';
  if (SYNC.on()) return SYNC.banner(); // tout est déjà gardé dans le dépôt, avec ses versions précédentes
  const s = state.settings, now = Date.now(), ref = s.lastExport || s.since;
  const age = ref ? Math.floor((now - ref) / DAY) : 0;
  if (age < EXPORT_EVERY || now - (s.exportSnooze || 0) < EXPORT_SNOOZE * DAY) return '';
  const title = s.lastExport ? `Ta dernière sauvegarde exportée a ${humanDur(age)}` : 'Tu n’as encore exporté aucune sauvegarde';
  return `<section class="card mb-6 flex flex-col gap-4 border-amber-500/30 bg-amber-500/[0.06] p-5 sm:flex-row sm:items-center">
    <span class="grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${TONES.amber}"><i data-lucide="hard-drive-download" class="h-5 w-5"></i></span>
    <div class="min-w-0 flex-1"><h2 class="font-bold">${title}</h2><p class="text-sm muted">Tes données ne vivent que dans ce navigateur. Exporte un fichier et range-le ailleurs (clé USB, cloud) pour ne rien perdre.</p></div>
    <div class="flex shrink-0 gap-2"><button type="button" class="btn btn-soft" data-action="export-later">Plus tard</button><button type="button" class="btn btn-primary" data-action="export"><i data-lucide="download" class="h-4 w-4"></i>Exporter</button></div></section>`;
}
function qBanner() {
  const toCheck = state.items.filter(i => i.verify && !i.archived).length;
  const fresh = !state.settings.qDone && !state.settings.qLater && !(SYNC.on() && state.items.length);
  let html = '';
  if (fresh) html += `<section class="card mb-6 flex flex-col gap-4 border-indigo-500/30 bg-gradient-to-r from-indigo-500/10 to-violet-500/10 p-5 sm:flex-row sm:items-center">
    <span class="grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${TONES.indigo}"><i data-lucide="clipboard-list" class="h-5 w-5"></i></span>
    <div class="min-w-0 flex-1"><h2 class="font-bold">Pré-remplis ton hub avec tes vraies échéances</h2><p class="text-sm muted">Réponds au questionnaire (5 minutes en mode express) : entretiens, contrats, papiers et santé sont créés tout seuls.</p></div>
    <div class="flex shrink-0 gap-2">${!SYNC.on() && location.protocol === 'https:' ? '<button type="button" class="btn btn-soft" data-action="nav" data-view="settings">J’ai déjà un hub</button>' : '<button type="button" class="btn btn-soft" data-action="q-later">Plus tard</button>'}<button type="button" class="btn btn-primary" data-action="nav" data-view="questionnaire">Commencer<i data-lucide="arrow-right" class="h-4 w-4"></i></button></div></section>`;
  if (toCheck) html += `<section class="card mb-6 flex flex-wrap items-center gap-3 p-4"><span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl ${TONES.sky}"><i data-lucide="calendar-search" class="h-[18px] w-[18px]"></i></span><p class="min-w-0 flex-1 text-sm"><strong>${toCheck} date${pl(toCheck)} estimée${pl(toCheck)}</strong> par le questionnaire, à confirmer. Ouvre l’élément et enregistre-le (ou marque-le fait) pour retirer la mention.</p><button type="button" class="btn btn-soft px-3 py-1.5 text-xs" data-action="goto" data-view="all" data-status="verify">Voir la liste<i data-lucide="arrow-right" class="h-3.5 w-3.5"></i></button></section>`;
  return html;
}
/* Échéances regroupées : en retard, aujourd'hui, dans la semaine… */
const PERIODS = ['En retard', 'Aujourd’hui', 'Dans les 7 jours', 'Dans le mois', 'Dans les 3 mois', 'Plus tard', 'Fait, archivé ou expiré'];
function periodOf(it) {
  const st = statusOf(it), n = daysUntil(it.nextDate);
  if (st === 'done' || st === 'expired') return 6;
  if (st === 'late') return 0;
  return n <= 0 ? 1 : n <= 7 ? 2 : n <= 31 ? 3 : n <= 92 ? 4 : 5;
}
function periodGroups(items) {
  const line = it => (periodOf(it) === 1 ? lineItem(it, { sub: `<span class="muted">${esc(it.asset || CATS[it.cat].short)}</span>`, right: it.time ? lineDate(it) : '', extra: tagVerify(it) }) : lineItem(it, { right: lineDate(it), extra: tagVerify(it) }));
  if (ui.sort === 'name') return lineGroup('Par nom', items.length, items.map(line));
  const groups = PERIODS.map((t, p) => { const l = items.filter(it => periodOf(it) === p); return l.length ? lineGroup(t, l.length, l.map(line), p ? '' : 'text-red-600 dark:text-red-400') : ''; });
  return duo(groups.slice(0, 3).join(''), groups.slice(3).join(''));
}
/* Deux colonnes sur grand écran, l'une sous l'autre ailleurs ; une seule partie remplie garde une largeur lisible */
const duo = (a, b) => (a && b ? `<div class="grid items-start gap-x-6 xl:grid-cols-2"><div class="min-w-0">${a}</div><div class="min-w-0">${b}</div></div>` : `<div class="max-w-4xl">${a || b}</div>`);
function viewAll() {
  const others = ui.q.trim() ? SEARCH.block(ui.q) : '';
  const scope = scoped(null);
  const items = sortItems(scope.filter(i => passStatus(i)));
  let body;
  if (items.length) body = ui.mode === 'table' ? `<div class="hidden md:block">${itemTable(items)}</div><div class="md:hidden">${periodGroups(items)}</div>` : periodGroups(items);
  else if (others) body = `<p class="card px-5 py-4 text-sm muted">Aucune échéance ne correspond à « ${esc(ui.q.trim())} ».</p>`;
  else body = `<div class="card grid place-items-center px-6 py-14 text-center"><span class="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-500/10 text-indigo-500"><i data-lucide="${ui.q ? 'search-x' : 'inbox'}" class="h-6 w-6"></i></span><p class="mt-4 font-semibold">${ui.q ? 'Aucun résultat' : 'Rien dans ce filtre'}</p><p class="mt-1 text-sm muted">${ui.q ? 'Essaie un autre mot-clé ou une autre catégorie.' : 'Change de filtre ou ajoute un nouvel élément.'}</p><button type="button" class="btn btn-primary mt-5" data-action="add"><i data-lucide="plus" class="h-4 w-4"></i>Ajouter</button></div>`;
  return others + toolbar(scope, { cats: true }) + body;
}

/* Assurances et abonnements : ce que ça coûte par mois, et ce qu'il faut décider bientôt */
function contractsSummary() {
  const live = liveItems(), of = c => live.filter(i => i.cat === c), ass = of('assurance'), abo = of('abonnement');
  const a = sum(ass.map(annualCost)), b = sum(abo.map(annualCost)), tot = a + b;
  if (!ass.length && !abo.length) return '';
  const part = (cat, label, v, n) => `<div class="flex items-center gap-2.5"><span class="h-3 w-3 shrink-0 rounded" style="background:${catColor(cat)}"></span><span class="min-w-0"><span class="block text-sm font-bold tabular-nums">${eur0(v / 12)}</span><span class="block text-[13px] leading-snug muted">${n} ${label}${pl(n)}</span></span></div>`;
  return `<section class="card mb-6 p-4 sm:p-5">
    <div class="flex flex-wrap items-baseline justify-between gap-x-4"><p class="text-3xl font-extrabold tabular-nums tracking-tight">${eur0(tot / 12)}<span class="text-base font-bold muted"> /mois</span></p><p class="text-sm font-semibold muted">${eur0(tot)} par an</p></div>
    ${tot ? `<div class="mt-3 flex h-3 gap-1">${[['assurance', a], ['abonnement', b]].filter(x => x[1]).map(([c, v]) => `<span class="rounded-full" style="flex:${Math.max(3, Math.round(v / tot * 100))};background:${catColor(c)}"></span>`).join('')}</div>` : ''}
    <div class="mt-3 grid grid-cols-2 gap-3">${part('assurance', 'assurance', a, ass.length)}${part('abonnement', 'abonnement', b, abo.length)}</div>
  </section>`;
}
/* Contrats à regarder : une date limite de résiliation approche, ou la reconduction demande une décision */
const toDecide = it => ['assurance', 'abonnement'].includes(it.cat) && !it.archived && (['late', 'urgent', 'soon'].includes(statusOf(it)) || (cancelInfo(it) || {}).alert);

const MODULE_SECTIONS = {
  contrats: [['assurance', 'Assurances actives', 'shield-check'], ['abonnement', 'Abonnements', 'repeat'], ['compteur', 'Relevés de compteurs', 'gauge']],
  logement: [['logement', 'Entretiens & remplacements', 'wrench'], ['garantie', 'Garanties électroménager & high-tech', 'badge-check']],
  admin: [['admin', 'Papiers, cartes & impôts', 'file-text'], ['sante', 'Santé & rendez-vous', 'heart-pulse']],
};
function viewRoutines() {
  const scope = scoped(['routine']);
  let html = toolbar(scope);
  const today0 = sortItems(scope.filter(i => !i.archived && daysUntil(i.nextDate) <= 0));
  const now = ui.status === 'all' ? today0.map(i => i.id) : []; // déjà en haut de page : pas répété dessous
  if (now.length) html += lineGroup('À faire aujourd’hui', now.length, today0.map(moduleLine));
  const groups = [['Quotidien', 'sun-medium', i => i.freq.unit === 'day'], ['Hebdomadaire', 'calendar-days', i => i.freq.unit === 'week'], ['Mensuel', 'calendar', i => i.freq.unit === 'month' && i.freq.n < 3], ['Trimestriel et plus', 'calendar-range', i => (i.freq.unit === 'month' && i.freq.n >= 3) || i.freq.unit === 'year' || i.freq.unit === 'once']];
  for (const [title, icon, test] of groups) {
    const items = sortItems(scope.filter(i => test(i) && passStatus(i) && !now.includes(i.id)));
    if (items.length || (title === 'Hebdomadaire' && !now.length)) html += sectionBlock({ cat: 'routine', title, icon, items });
  }
  return html;
}
function viewModule(key) {
  if (key === 'vehicules') return viewVehicles();
  if (key === 'routines') return viewRoutines();
  const cats = VIEWS[key].cats;
  const scope = scoped(cats);
  let html = toolbar(scope);
  const decide = key === 'contrats' && ui.status === 'all' ? sortItems(scope.filter(i => passStatus(i) && toDecide(i))) : [];
  if (key === 'contrats') html += contractsSummary() + (decide.length ? lineGroup('À décider bientôt', decide.length, decide.map(moduleLine), 'text-amber-700 dark:text-amber-300') : '');
  const blocks = [];
  for (const [cat, title, icon] of MODULE_SECTIONS[key]) {
    const items = sortItems(scope.filter(i => i.cat === cat && passStatus(i) && !decide.includes(i)));
    if (!items.length && decide.some(i => i.cat === cat)) continue;
    blocks.push(sectionBlock({ cat, title, icon, items, renderer: cat === 'garantie' ? warrantyCard : null }));
  }
  html += key === 'logement' ? blocks.join('') : duo(blocks[0] || '', blocks.slice(1).join('')); // les garanties sont déjà des cartes côte à côte
  if (key === 'contrats') html += meterPanel(scope);
  return html;
}
/* Consommation de chaque compteur, relevé après relevé */
const metersWithData = scope => scope.filter(i => i.cat === 'compteur' && !i.archived && meterSeries(i).length);
function meterPanel(scope) {
  const ms = metersWithData(scope);
  if (!ms.length) return `<p class="-mt-4 mb-8 flex items-start gap-2 text-xs muted"><i data-lucide="info" class="mt-0.5 h-3.5 w-3.5 shrink-0"></i>Note l’index du compteur en validant « Fait » sur un relevé : dès le deuxième, le hub affiche ta consommation par mois et son évolution.</p>`;
  return `<section class="mb-8"><h2 class="mb-4 flex items-center gap-2 font-bold"><i data-lucide="chart-line" class="h-[18px] w-[18px] text-teal-500"></i>Consommation</h2><div class="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">${ms.map(it => {
    const s = meterStats(it), u = meterUnit(it), last = meterSeries(it).slice(-1)[0];
    return `<section class="card p-5"><div class="mb-3 flex items-start justify-between gap-3"><div class="min-w-0"><h3 class="truncate font-semibold">${esc(cap(it.title.replace(/^relevé\s+(du\s+)?(compteur\s+)?/i, '')))}</h3><p class="text-xs muted">Dernière période : ${nfInt.format(Math.round(last.used))}${u ? ' ' + u : ''} en ${last.days} j</p></div><div class="text-right"><div class="text-lg font-extrabold tabular-nums">${nfInt.format(Math.round(s.perMonth))}</div><div class="text-[11px] muted">${u || 'unités'} / mois</div></div></div>${meterChart(it)}</section>`;
  }).join('')}</div></section>`;
}
function meterChart(it) {
  const ser = meterSeries(it).slice(-12), u = meterUnit(it), un = u ? ' ' + u : '';
  return svgChart(ser.map(p => ({ x: dfShort.format(parse(p.to)).replace(/ \d{4}$/, ''), y: Math.round(p.perMonth), tip: `Du ${fmtDate(p.from)} au ${fmtDate(p.to)} : ${nfInt.format(Math.round(p.used))}${un} en ${p.days} j · ≈ ${nfInt.format(Math.round(p.perMonth))}${un}/mois` })),
    { type: 'bar', color: catColor('compteur'), label: 'Consommation par mois de ' + it.title });
}

/* Part de l'intervalle déjà écoulée, en temps ou en kilomètres (la plus avancée des deux) */
function wear(it) {
  if (it.freq.unit === 'once' || it.archived) return null;
  const end = parse(it.nextDate), start = it.lastDone ? parse(it.lastDone) : addPeriod(end, -it.freq.n, it.freq.unit), total = daysBetween(start, end);
  const k = kmInfo(it), km = k && k.left !== null ? 1 - k.left / it.km : 0;
  return Math.min(1, Math.max(0, km, total > 0 ? daysBetween(start, today()) / total : 1));
}
function gauge(it) {
  const w = wear(it); if (w === null) return '';
  return `<div class="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10" title="${Math.round(w * 100)} % de l’intervalle écoulé"><div class="h-full rounded-full" style="width:${Math.max(3, Math.round(w * 100))}%;background:${STATUS[statusOf(it)].bar}"></div></div>`;
}
function viewVehicles() {
  const vItems = state.items.filter(i => i.cat === 'vehicule');
  const assets = [...new Set(vItems.map(i => i.asset).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr'));
  const visible = it => passSearch(it) && passStatus(it);
  const scope = state.items.filter(it => (it.cat === 'vehicule' || assets.includes(it.asset)) && passSearch(it));
  const others = sortItems(vItems.filter(i => !i.asset && visible(i)));
  const live = name => state.items.filter(i => i.asset === name && !i.archived && statusOf(i) !== 'expired');
  const cur = assets.includes(ui.veh) ? ui.veh : assets[0];
  const shown = ui.q.trim() ? assets.filter(a => scope.some(i => i.asset === a && passStatus(i))) : assets.filter(a => a === cur);
  const col = catColor('vehicule'), icon = name => (/moto|scooter|v[ée]lo|quad/i.test(name) ? 'bike' : 'car');
  let html = '';
  if (assets.length > 1 && !ui.q.trim()) html += `<div class="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="group" aria-label="Véhicule affiché">${assets.map(a => { const n = live(a).filter(isUrgent).length, on = a === cur; return `<button type="button" class="card flex min-h-[52px] min-w-[8.5rem] flex-1 items-center gap-2.5 px-3.5 text-left sm:max-w-[16rem] ${on ? '!border-indigo-500 !bg-indigo-500/10' : ''}" data-action="veh" data-value="${esc(a)}" aria-pressed="${on}"><i data-lucide="${icon(a)}" class="h-5 w-5 shrink-0 ${on ? 'text-indigo-600 dark:text-indigo-300' : 'muted'}"></i><span class="min-w-0 flex-1 truncate text-[15px] font-bold">${esc(a)}</span>${n ? `<span class="grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1.5 text-[11px] font-bold text-white" title="${n} urgent${pl(n)}">${n}</span>` : ''}</button>`; }).join('')}</div>`;
  const body = shown.map(name => {
    const all = live(name), urgent = all.filter(isUrgent).length, odo = odoEstimate(name);
    const items = sortItems(state.items.filter(i => i.asset === name && visible(i)));
    const care = items.filter(i => i.cat === 'vehicule').sort((a, b) => (ui.sort === 'date' ? (wear(b) ?? -1) - (wear(a) ?? -1) : 0)), papers = items.filter(i => i.cat !== 'vehicule');
    const careLine = it => lineItem(it, { sub: `<span class="${relCls(dispStatus(it))}">${relLabel(it)}</span><span class="muted"> · ${freqLabel(it.freq)}${it.km ? `, ${nfInt.format(it.km)} km` : ''}</span>`, extra: gauge(it) + trackLine(it) + tagVerify(it) });
    const guess = odo && odo.guessed ? ` · environ ${nfInt.format(Math.round(odo.est / 100) * 100)} km aujourd’hui` : '';
    return `<section class="mb-7">
      <div class="card mb-5 p-4 sm:p-5">
        <div class="flex items-center gap-3">
          <span class="grid h-11 w-11 shrink-0 place-items-center rounded-2xl" style="background:${hexA(col, 0.14)};color:${col}"><i data-lucide="${icon(name)}" class="h-6 w-6"></i></span>
          <div class="min-w-0 flex-1"><h2 class="truncate text-lg font-bold leading-tight">${esc(name)}</h2><p class="text-[13px] ${urgent ? REL_CLS.late : 'muted'}">${urgent ? `${urgent} chose${pl(urgent)} urgente${pl(urgent)}` : `${all.length} élément${pl(all.length)} suivi${pl(all.length)}`}</p></div>
          <button type="button" class="btn btn-soft px-3" data-action="add" data-cat="vehicule" data-asset="${esc(name)}" aria-label="Ajouter pour ${esc(name)}"><i data-lucide="plus" class="h-4 w-4"></i><span class="hidden sm:inline">Ajouter</span></button>
        </div>
        <label class="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-slate-900/[0.04] p-3 pl-4 dark:bg-white/[0.05]" title="Kilométrage affiché au compteur : sert aux entretiens « tous les X km »"><span class="min-w-0"><span class="block text-sm font-semibold">Compteur</span><span class="block text-[13px] leading-snug muted">${odo ? `Noté le ${fmtDate(odo.date)}${guess}` : 'À noter'}</span></span><span class="flex shrink-0 items-baseline gap-1.5"><input type="number" min="0" step="1" inputmode="numeric" class="input w-28 px-2.5 py-2 text-right text-lg font-extrabold tabular-nums" data-change="odo" data-asset="${esc(name)}" value="${odo ? odo.km : ''}" placeholder="0" aria-label="Kilométrage actuel de ${esc(name)}" /><span class="text-sm font-semibold muted">km</span></span></label>
      </div>
      ${duo(care.length ? lineGroup('Entretiens', care.length, care.map(careLine)) : '', papers.length ? lineGroup('Papiers et assurance', papers.length, papers.map(moduleLine)) : '')}${items.length ? '' : filterEmpty()}
    </section>`;
  }).join('');
  html += (assets.length ? body : '') + (others.length || !assets.length ? sectionBlock({ cat: 'vehicule', title: assets.length ? 'Général (tous véhicules)' : 'Véhicules', icon: 'car', items: others }) : '');
  if (!vItems.length) html += `<p class="text-sm muted">Astuce : renseigne « Rattaché à » (ex. Voiture, Moto) dans les options avancées pour regrouper entretiens et assurances par véhicule.</p>`;
  return (vItems.length ? toolbar(scope) : '') + html;
}

/* Calendrier annuel : les douze mois d'un coup d'œil, puis le détail du mois choisi */
function viewTimeline() {
  const proj = buildProjection(scoped(null).filter(i => !i.archived));
  const life = ui.cat === 'all' && !ui.q.trim(), T = fmt(today());
  const months = proj.map(b => {
    const last = fmt(new Date(b.date.getFullYear(), b.date.getMonth() + 1, 0));
    return [...b.events.map(e => ({ ...e, d: e.late ? '' : fmt(e.date) })), ...(life ? LIFE.between(fmt(b.date) < T ? T : fmt(b.date), last) : [])].sort((x, y) => x.d.localeCompare(y.d));
  });
  const max = Math.max(1, ...months.map(m => m.length)), sel = Math.min(11, Math.max(0, ui.month | 0)), evs = months[sel];
  const cell = (b, i) => { const n = months[i].length, on = i === sel; return `<button type="button" class="relative flex min-h-[5.25rem] flex-col justify-between overflow-hidden rounded-2xl border p-3 text-left transition ${on ? 'border-indigo-500 ring-2 ring-indigo-500/50' : 'border-transparent hover:border-indigo-500/40'}" style="background:rgb(var(--a5) / ${(n ? 0.08 + 0.34 * n / max : 0.04).toFixed(2)})" data-action="month" data-value="${i}" aria-pressed="${on}" aria-label="${cap(dfMonth.format(b.date))}, ${n} date${pl(n)}"><span class="text-[13px] font-bold">${cap(dfMonthOnly.format(b.date))}${b.date.getMonth() === 0 ? `<span class="muted"> ${b.date.getFullYear()}</span>` : ''}</span><span class="text-2xl font-extrabold leading-none tabular-nums">${n || '<span class="text-base font-semibold muted">–</span>'}</span></button>`; };
  const evRow = e => (e.it ? lineItem(e.it, { sub: e.late ? null : `<span class="muted">${[cap(dfWeekday.format(e.date)), e.it.asset && esc(e.it.asset)].filter(Boolean).join(' · ')}</span>`, right: e.late ? '' : sideText(dfDM.format(e.date)), tick: e.late || fmt(e.date) === e.it.nextDate })
    : `<li class="ligne pr-3" data-action="nav" data-view="${e.view}" ${e.recap ? `data-recap="${esc(e.recap)}"` : ''} tabindex="0"><span class="grid h-8 w-8 shrink-0 place-items-center rounded-lg ${TONES[e.tone]}"><i data-lucide="${e.icon}" class="h-4 w-4"></i></span><div class="min-w-0 flex-1">${lineTitle(e.t)}<div class="text-[13px] leading-snug muted">${[cap(dfWeekday.format(parse(e.d))), e.sub].filter(Boolean).join(' · ')}</div></div>${sideText(dfDM.format(parse(e.d)))}</li>`);
  return `<div class="mb-5">${catChips()}${ui.q ? `<div class="mt-3 flex flex-wrap items-center gap-2 text-sm muted"><i data-lucide="search" class="h-4 w-4"></i>Filtré sur « <span class="font-semibold text-slate-900 dark:text-white">${esc(ui.q)}</span> »<button type="button" class="btn btn-ghost px-2 py-1 text-xs" data-action="clear-search">Effacer</button></div>` : ''}</div>
  <div class="grid items-start gap-6 xl:grid-cols-2"><div class="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-2.5">${proj.map(cell).join('')}</div>
  <div>${evs.length ? lineGroup(cap(dfMonth.format(proj[sel].date)), `${evs.length} date${pl(evs.length)}`, evs.map(evRow)) : `<h2 class="titre-g">${cap(dfMonth.format(proj[sel].date))}</h2>${smallEmpty('sun', 'Mois calme', 'Rien de prévu pour l’instant.')}`}</div></div>`;
}

/* Bloc « Sauvegarde automatique » des paramètres, selon l'état du fichier */
function autoFileBlock() {
  const st = AUTOFILE.status(), m = AUTOFILE.info(), dir = AUTOFILE.kind() === 'dir', name = esc(m.name || (dir ? 'le dossier' : 'le fichier'));
  const when = m.at ? `dernière écriture : ${dfStamp.format(m.at)}` : 'pas encore écrit';
  const b = (action, icon, label, cls = 'btn-soft') => `<button type="button" class="btn ${cls} px-3 py-1.5 text-xs" data-action="${action}"><i data-lucide="${icon}" class="h-3.5 w-3.5"></i>${label}</button>`;
  const fromFile = location.protocol === 'file:' ? ' Ouvert en double-clic, ce navigateur la bloque : essaie Chrome ou Edge à jour.' : '';
  const restore = dir ? b('autofile-copies', 'folder-clock', 'Restaurer depuis le dossier') : '';
  const V = {
    unsupported: ['hard-drive', 'muted', 'Sauvegarde automatique indisponible ici', `Elle demande Chrome ou Edge sur ordinateur.${fromFile} En attendant, exporte une sauvegarde de temps en temps.`, ''],
    off: AUTOFILE.canDir
      ? ['hard-drive', 'muted', 'Sauvegarde automatique : désactivée', 'Choisis une fois un dossier (par exemple « Sauvegardes hub » dans OneDrive) : le hub y garde une copie par jour, mise à jour à chaque modification, avec les 7 dernières et une par mois. Un effacement ou un mauvais import ne touche que la copie du jour.', b('autofile-choose', 'folder-plus', 'Choisir le dossier', 'btn-primary')]
      : ['hard-drive', 'muted', 'Sauvegarde automatique : désactivée', 'Choisis une fois un fichier (dans OneDrive par exemple) : le hub y recopiera tout à chaque modification. Pour revenir à cet état plus tard, il suffira d’importer ce fichier.', b('autofile-choose', 'file-plus', 'Choisir le fichier', 'btn-primary')],
    on: dir
      ? ['hard-drive-upload', 'text-emerald-600 dark:text-emerald-400', `Sauvegarde automatique dans le dossier « ${name} »`, `Une copie par jour, mise à jour après chaque modification · ${when}.`, restore + b('autofile-choose', 'folder-open', 'Changer de dossier') + b('autofile-stop', 'circle-stop', 'Arrêter')]
      : ['hard-drive-upload', 'text-emerald-600 dark:text-emerald-400', `Sauvegarde automatique dans « ${name} »`, `Mise à jour après chaque modification · ${when}.${AUTOFILE.canDir ? ' Un seul fichier : un effacement y est recopié aussitôt. Passe à un dossier pour garder aussi les copies des jours précédents.' : ''}`, (AUTOFILE.canDir ? b('autofile-choose', 'folder-plus', 'Passer à un dossier', 'btn-primary') : b('autofile-choose', 'file-pen', 'Changer de fichier')) + b('autofile-stop', 'circle-stop', 'Arrêter')],
    paused: ['hard-drive', 'text-amber-700 dark:text-amber-300', 'Sauvegarde automatique en pause', `Le navigateur redemande ton accord pour écrire dans ${dir ? 'le dossier ' : ''}« ${name} » (${when}).`, b('autofile-resume', 'play', 'Reprendre', 'btn-primary') + restore + b('autofile-stop', 'circle-stop', 'Arrêter')],
    error: ['triangle-alert', 'text-red-600 dark:text-red-400', 'Écriture de la sauvegarde impossible', `${esc(AUTOFILE.error())} (${when}). ${dir ? 'Le dossier' : 'Le fichier'} a peut-être été déplacé ou supprimé.`, b('autofile-resume', 'rotate-cw', 'Réessayer') + b('autofile-choose', AUTOFILE.canDir ? 'folder-plus' : 'file-plus', AUTOFILE.canDir ? 'Choisir un autre dossier' : 'Choisir un autre fichier')],
  }[st];
  return `<div class="mt-5 flex flex-col gap-3 rounded-2xl border border-slate-200/80 p-4 sm:flex-row sm:items-center dark:border-white/[0.07]"><i data-lucide="${V[0]}" class="h-5 w-5 shrink-0 ${V[1]}"></i><div class="min-w-0 flex-1"><p class="text-sm font-semibold">${V[2]}</p><p class="mt-0.5 text-xs muted">${V[3]}</p></div>${V[4] ? `<div class="flex shrink-0 flex-wrap gap-2">${V[4]}</div>` : ''}</div>`;
}
function viewSettings() {
  const st = state.settings, n = state.items.length, demo = demoSplit().plain.length;
  let size = 0; try { size = new Blob([JSON.stringify(stored()), JSON.stringify(Q.answers())]).size; } catch (e) {}
  const saved = state.savedAt ? dfStamp.format(state.savedAt) : '—', bks = readBackups();
  const exported = st.lastExport ? `Dernier export : ${dfStamp.format(st.lastExport)}` : 'Aucun export pour l’instant';
  const dataBtn = (action, icon, title, sub, danger) => `<button type="button" class="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white/40 p-4 text-left transition dark:border-white/[0.07] dark:bg-white/[0.02] ${danger ? 'hover:border-red-400/60 hover:bg-red-500/5' : 'hover:border-indigo-400/60 hover:bg-indigo-500/5'}" data-action="${action}"><span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl ${danger ? TONES.red : TONES.indigo}"><i data-lucide="${icon}" class="h-[18px] w-[18px]"></i></span><span><span class="block text-sm font-semibold">${title}</span><span class="mt-0.5 block text-xs muted">${sub}</span></span></button>`;
  const choice = (action, k, on, left, l, sub) => `<button type="button" class="flex min-w-0 items-center gap-3 rounded-2xl border p-3 text-left transition sm:p-4 ${on ? 'border-indigo-500 bg-indigo-500/10 ring-4 ring-indigo-500/15' : 'border-slate-200/80 hover:border-slate-300 dark:border-white/[0.08] dark:hover:border-white/20'}" data-action="${action}" data-value="${k}" aria-pressed="${on}">${left}<span class="min-w-0"><span class="block text-sm font-semibold">${l}</span><span class="block text-xs muted">${sub}</span></span></button>`;
  const themeBtns = Object.entries(LOOKS).map(([k, [l, ic, sub, bg]]) => choice('set-theme', k, lookOf() === k, `<span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl ring-1 ring-inset ring-slate-500/30" style="background:${bg};color:${{ nuit: '#818cf8', clair: '#4f46e5', noir: '#34d399', foret: '#cbe265' }[k]}"><i data-lucide="${ic}" class="h-[18px] w-[18px]"></i></span>`, l, sub)).join('');
  const homeBtns = Object.entries(HOMES).map(([k, [l, ic, sub]]) => choice('home', k, st.home === k, `<span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl ${TONES.indigo}"><i data-lucide="${ic}" class="h-[18px] w-[18px]"></i></span>`, l, sub)).join('');
  const thr = (k, dot, l) => `<label class="block rounded-2xl border border-slate-200/80 p-4 dark:border-white/[0.08]"><span class="flex items-center gap-2 text-sm font-semibold"><span class="h-2 w-2 rounded-full ${dot}"></span>${l}</span><span class="mt-2 flex items-center gap-2 text-sm muted">≤ <input type="number" min="1" max="365" value="${st[k]}" data-change="${k}" class="input w-20 py-1.5 text-center" /> jours</span></label>`;
  return `<div class="grid gap-4 sm:gap-6 lg:grid-cols-2">
    <section class="card p-4 sm:p-6 lg:col-span-2">${panelHead('refresh-cw', 'indigo', 'Synchronisation', 'Le même hub sur le téléphone et le PC')}${SYNC.block()}</section>
    <section class="card p-4 sm:p-6">${panelHead('palette', 'violet', 'Couleurs', 'Propres à cet appareil')}<div class="grid gap-3 sm:grid-cols-2">${themeBtns}</div></section>
    <section class="card p-4 sm:p-6">${panelHead('layout-template', 'indigo', 'Page « Ma semaine »', 'Propre à cet appareil')}<div class="grid gap-3">${homeBtns}</div></section>
    <section class="card p-6 lg:col-span-2">${panelHead('bell-ring', 'amber', 'Seuils d’alerte', 'Quand une échéance change de couleur')}<div class="grid grid-cols-2 gap-3">${thr('urgentDays', 'bg-orange-500', 'Urgent')}${thr('soonDays', 'bg-amber-400', 'Bientôt')}</div><p class="mt-3 text-xs muted">Date dépassée : rouge. Au-delà du seuil « Bientôt » : vert (à jour). Les assurances et abonnements à jour s’affichent en violet.</p></section>
    <section class="card p-6 lg:col-span-2">${panelHead('database', 'indigo', 'Données & sauvegarde', `${n} élément${pl(n)} · ${(size / 1024).toFixed(1).replace('.', ',')} Ko · dernier enregistrement : ${saved}`)}
      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        ${dataBtn('export', 'download', 'Exporter une sauvegarde', `Fichier .json à garder en lieu sûr. ${exported}.`)}
        ${dataBtn('import', 'upload', 'Importer une sauvegarde', 'Remplace les données actuelles')}
        ${dataBtn('ics', 'calendar-plus', 'Exporter vers mon agenda', 'Fichier .ics avec rappel 7 jours avant')}
        ${demo ? dataBtn('purge-demo', 'eraser', 'Retirer les exemples restants', `${demo} élément${pl(demo)} de démonstration encore présent${pl(demo)} ; les tiens sont gardés`) : ''}
        ${dataBtn('wipe', 'trash-2', 'Tout effacer', 'Repartir d’un hub vide', true)}
      </div>
      ${bks.length ? `<p class="label mt-5">Copies de secours automatiques</p><ul class="space-y-2">${bks.map(b => { const k = b.state.items.length; return `<li class="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/80 px-4 py-3 dark:border-white/[0.07]"><i data-lucide="history" class="h-4 w-4 shrink-0 muted"></i><span class="min-w-0 flex-1 text-sm"><span class="font-semibold">${dfStamp.format(+b.at)}</span> <span class="muted">· ${esc(b.reason)} · ${k} élément${pl(k)}</span></span><button type="button" class="btn btn-soft px-3 py-1.5 text-xs" data-action="restore" data-id="${esc(b.id)}"><i data-lucide="rotate-ccw" class="h-3.5 w-3.5"></i>Restaurer</button></li>`; }).join('')}</ul>` : ''}
      ${autoFileBlock()}
      <p class="mt-4 flex items-start gap-2 text-xs muted"><i data-lucide="info" class="mt-0.5 h-3.5 w-3.5 shrink-0"></i>${SYNC.on() ? 'Les données sont enregistrées dans ce navigateur et dans ton dépôt GitHub privé, qui garde aussi les versions précédentes. Tu peux exporter' : 'Les données sont enregistrées dans ce navigateur (LocalStorage), sur cet appareil uniquement. Exporte régulièrement'} une sauvegarde pour ne rien perdre. Avant un import, un remplacement ou un effacement, l’état précédent est gardé ici en copie de secours (les ${BACKUP_MAX} dernières).</p>
    </section>
    <section class="card p-6 lg:col-span-2">${panelHead('bell-ring', 'emerald', 'Rappels & application', 'Être prévenu sans ouvrir le hub, et l’installer')}${NOTIFY.block()}</section>
    <section class="card p-6 lg:col-span-2">${panelHead('keyboard', 'teal', 'Raccourcis clavier', 'Pour aller plus vite')}<div class="grid gap-2 text-sm sm:grid-cols-2 xl:grid-cols-4">${[['N', 'Ajout rapide'], ['/', 'Rechercher'], ['Ctrl + K', 'Rechercher'], ['Échap', 'Fermer la fenêtre']].map(([k, l]) => `<div class="flex items-center justify-between rounded-xl bg-slate-900/[0.03] px-3 py-2.5 dark:bg-white/[0.03]"><span>${l}</span><kbd class="kbd">${k}</kbd></div>`).join('')}</div></section>
  </div>`;
}

/* ============================================================
   Recherche dans la vie perso et le carnet
   ============================================================ */
const SEARCH = (() => {
  const DAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
  function snippet(text, n) {
    const t = String(text || '').replace(/\s+/g, ' '), i = norm(t).indexOf(n);
    if (i < 0) return '';
    const s = Math.max(0, i - 30);
    return (s ? '…' : '') + t.slice(s, i + n.length + 60).trim() + (i + n.length + 60 < t.length ? '…' : '');
  }
  function results(q) {
    const n = norm(q).trim(); if (!n) return [];
    const has = (...xs) => norm(xs.filter(Boolean).join(' ')).includes(n);
    const out = [], add = (where, icon, title, sub, find) => out.push({ view: where.split(':')[0], tab: where.split(':')[1] || '', icon, title: String(title || '').slice(0, 120), sub, find: String(find || title || '').slice(0, 120) });
    const l = state.life;
    l.people.forEach(p => has(p.name, p.notes) && add('loisirs', 'user-round', p.name || 'Proche', 'Amis & famille'));
    l.outings.forEach(o => has(o.t, o.who, o.place) && add('loisirs', 'calendar-heart', o.t || 'Sortie', [o.d && fmtDate(o.d), o.who, o.place].filter(Boolean).join(' · ') || 'Sortie'));
    l.ideas.forEach(i => has(i.t) && add('loisirs', 'lightbulb', i.t, 'Idée à essayer'));
    l.projects.forEach(p => {
      if (has(p.title, p.notes)) add('projets', 'rocket', p.title || 'Projet', snippet(p.notes, n) || 'Projet');
      p.steps.forEach(s => has(s.t) && add('projets', 'list-checks', s.t, `Étape · ${p.title || 'Projet'}`));
    });
    l.salons.forEach(s => {
      if (has(s.name, s.place, s.notes)) add('minitaku', 'store', s.name || 'Salon', [s.date && fmtDate(s.date), s.place].filter(Boolean).join(' · ') || 'Salon');
      s.steps.forEach(x => has(x.t) && add('minitaku', 'package-check', x.t, `Préparatif · ${s.name || 'Salon'}`));
    });
    l.mkTodo.forEach(i => has(i.t) && add('minitaku', 'list-todo', i.t, 'Minitaku · à faire'));
    l.mkIdeas.forEach(i => has(i.t) && add('minitaku', 'lightbulb', i.t, 'Minitaku · à penser'));
    l.notes.forEach(nt => {
      if (has(nt.title, nt.body)) add('carnet:' + nt.id, 'notebook-pen', nt.title || 'Note', snippet(nt.body, n) || 'Carnet', has(nt.body) ? n : nt.title.split(':').pop().trim());
      nt.who.forEach(p => { const its = p.items.filter(i => has(i.t)); if (has(p.name) || its.length) add('carnet:' + nt.id, 'gift', p.name || nt.title || 'Idées cadeaux', its.length ? its.map(i => i.t).join(', ') : `${nt.title || 'Carnet'} · ${p.items.length} idée${pl(p.items.length)}`, has(p.name) || !its.length ? p.name : its[0].t); });
    });
    l.meals.forEach((m, i) => has(m.midi, m.soir) && add('forme:menus', 'utensils', [m.midi, m.soir].filter(Boolean).join(' / '), `Menu du ${DAYS[i]}`, has(m.midi) ? m.midi : m.soir));
    l.shopping.forEach(i => !i.done && has(i.t) && add('courses', 'shopping-cart', i.t, 'Liste de courses'));
    l.mealIdeas.forEach(i => has(i.t) && add('forme:menus', 'chef-hat', i.t, 'Idée de repas'));
    l.diet.forEach(i => has(i.t) && add('forme:jour', 'salad', i.t, 'Objectif alimentaire'));
    l.sport.days.forEach((d, i) => has(d.a) && add('sport:programme', 'dumbbell', d.a, `Sport · ${DAYS[i]}`));
    l.contacts.forEach(c => has(c.t, c.tel, c.n) && add('urgence', 'phone', c.t || c.tel, [c.tel, c.n].filter(Boolean).join(' · ') || 'Contact utile'));
    l.sport.plans.forEach(p => { const xs = p.items.filter(it => has(it.x)); if (has(p.t) || xs.length) add('sport:programme', 'dumbbell', p.t || 'Séance', xs.length ? xs.map(it => it.x).join(', ') : 'Séance type'); });
    return out;
  }
  function block(q) {
    const r = results(q); if (!r.length) return '';
    const shown = r.slice(0, 24);
    return `<section class="card mb-6 p-5">${panelHead('search', 'violet', 'Ailleurs dans le hub', `${r.length} résultat${pl(r.length)} dans ta vie perso et ton carnet`)}
      <ul class="grid gap-1 sm:grid-cols-2 xl:grid-cols-3">${shown.map(x => `<li><button type="button" class="flex w-full min-w-0 items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-slate-900/[0.04] dark:hover:bg-white/[0.04]" data-action="search-go" data-view="${x.view}" data-tab="${x.tab}" data-find="${esc(x.find)}"><span class="grid h-8 w-8 shrink-0 place-items-center rounded-lg ${TONES.violet}"><i data-lucide="${x.icon}" class="h-4 w-4"></i></span><span class="min-w-0"><span class="block truncate text-sm font-semibold">${esc(x.title)}</span><span class="block truncate text-xs muted">${esc(VIEWS[x.view].label)} · ${esc(x.sub)}</span></span></button></li>`).join('')}</ul>
      ${r.length > shown.length ? `<p class="mt-2 text-center text-xs muted">+ ${r.length - shown.length} autre${pl(r.length - shown.length)} : précise ta recherche.</p>` : ''}</section>`;
  }
  /* Dans la vue affichée, retrouve l'élément qui porte ce texte (champ de saisie ou texte),
     le fait défiler au centre et le surligne un instant */
  function focusHit(text) {
    const n = norm(text).trim(), root = fEl('view').querySelector('[data-hit]') || fEl('view');
    if (!n) return;
    const fields = [...root.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=hidden]), textarea')];
    let el = fields.find(x => norm(x.value).trim() === n) || fields.find(x => norm(x.value).includes(n));
    if (!el) {
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let best = null, node;
      while ((node = w.nextNode())) { const t = norm(node.nodeValue); if (t.includes(n) && (!best || t.length < best.len)) best = { len: t.length, el: node.parentElement }; }
      el = best && best.el;
    }
    if (!el) return;
    for (let d = el.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) d.open = true;
    const box = el.closest('li, article, tr') || (el.matches('input, textarea') ? el : el.closest('div, p, section') || el);
    flash(box);
  }
  function flash(box, block = 'center') {
    box.scrollIntoView({ block, behavior: 'smooth' });
    box.classList.remove('search-hit'); void box.offsetWidth; box.classList.add('search-hit');
    setTimeout(() => box.classList.remove('search-hit'), 2700);
  }
  return { results, block, focusHit, flash };
})();

/* ============================================================
   Rappels (notifications) et installation en application
   Les notifications partent une fois par jour, quand le hub est ouvert (même en arrière-plan).
   ============================================================ */
const NOTIFY = (() => {
  const supported = 'Notification' in window;
  const perm = () => (supported ? Notification.permission : 'unsupported');
  const standalone = () => !!(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (ui.view === 'settings') renderView(); });
  window.addEventListener('appinstalled', () => { installEvt = null; toast('Application installée', 'Le hub a maintenant sa propre fenêtre et son icône.'); if (ui.view === 'settings') renderView(); });
  /* Ce qui mérite un rappel : échéances urgentes ou en retard, anniversaires du jour et du lendemain */
  function due() {
    const items = liveItems().filter(i => isReminder(i) && isUrgent(i)).sort(byDate);
    const bdays = LIFE.birthdays ? LIFE.birthdays(1) : [];
    const cancels = cancelWatch().filter(x => x.ci.days <= state.settings.urgentDays);
    return { items, bdays, cancels };
  }
  async function show(title, body) {
    const opt = { body, icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', tag: 'lifehomehub-daily', lang: 'fr', data: { hash: '#/all' } };
    try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg) { await reg.showNotification(title, opt); return; } } catch (e) {}
    try { const n = new Notification(title, opt); n.onclick = () => { window.focus(); nav('all', { status: 'urgent' }); n.close(); }; } catch (e) { console.warn('Notification impossible', e); }
  }
  function check(force = false) {
    if (perm() !== 'granted' || (!force && !state.settings.notify)) return;
    const day = fmt(today());
    if (!force && (state.settings.lastNotify === day || PUSH.on())) return;
    const { items, bdays, cancels } = due();
    if (!force) { state.settings.lastNotify = day; save(); }
    if (!items.length && !bdays.length && !cancels.length) { if (force) show('Life & Home Hub', 'Rien d’urgent pour l’instant. Les rappels arriveront ici.'); return; }
    const late = items.filter(i => statusOf(i) === 'late').length;
    const title = items.length ? `${items.length} échéance${pl(items.length)} à traiter${late ? ` (dont ${late} en retard)` : ''}` : bdays.length ? (bdays.every(b => b.memory) ? 'Une pensée' : 'Anniversaire en vue') : 'Contrat à résilier ?';
    const lines = [...cancels.map(x => `✂ ${x.it.title} : à résilier avant le ${fmtDate(x.ci.by)}`), ...bdays.map(b => `${b.memory ? '🕊️' : '🎂'} ${b.p.name} : ${b.days === 0 ? 'aujourd’hui' : 'demain'}`), ...items.slice(0, 4).map(i => `${i.title} : ${relLabel(i).toLowerCase()}`)];
    if (items.length > 4) lines.push(`+ ${items.length - 4} autre${pl(items.length - 4)}`);
    show(title, lines.join('\n'));
  }
  async function enable() {
    if (!supported) { toast('Notifications indisponibles', 'Ce navigateur ne sait pas afficher de notifications.', null, 'warn'); return; }
    const p = await Notification.requestPermission();
    state.settings.notify = p === 'granted'; state.settings.lastNotify = ''; save();
    if (p === 'granted') { toast('Rappels activés', 'Une notification par jour quand quelque chose est urgent.'); check(); }
    else toast('Notifications bloquées', 'Autorise-les dans les réglages du site (icône à gauche de l’adresse), puis réessaie.', null, 'warn');
    if (ui.view === 'settings') renderView();
  }
  function disable() { state.settings.notify = false; save(); if (ui.view === 'settings') renderView(); toast('Rappels désactivés', '', null, 'info'); }
  async function install() {
    if (!installEvt) return;
    installEvt.prompt();
    try { await installEvt.userChoice; } catch (e) {}
    installEvt = null; if (ui.view === 'settings') renderView();
  }
  function block() {
    const p = perm(), on = state.settings.notify && p === 'granted';
    const b = (action, icon, label, cls = 'btn-soft') => `<button type="button" class="btn ${cls} px-3 py-1.5 text-xs" data-action="${action}"><i data-lucide="${icon}" class="h-3.5 w-3.5"></i>${label}</button>`;
    const row = (icon, cls, title, sub, btns) => `<div class="flex flex-col gap-3 rounded-2xl border border-slate-200/80 p-4 sm:flex-row sm:items-center dark:border-white/[0.07]"><i data-lucide="${icon}" class="h-5 w-5 shrink-0 ${cls}"></i><div class="min-w-0 flex-1"><p class="text-sm font-semibold">${title}</p><p class="mt-0.5 text-xs muted">${sub}</p></div>${btns ? `<div class="flex shrink-0 flex-wrap gap-2">${btns}</div>` : ''}</div>`;
    const notif = p === 'unsupported' ? row('bell-off', 'muted', 'Notifications indisponibles', 'Ce navigateur ne gère pas les notifications.', '')
      : p === 'denied' ? row('bell-off', 'text-amber-700 dark:text-amber-300', 'Notifications bloquées par le navigateur', 'Autorise-les dans les réglages du site (icône à gauche de l’adresse), puis reviens ici.', '')
      : on ? row('bell-ring', 'text-emerald-600 dark:text-emerald-400', 'Rappels activés', 'Une notification par jour s’il y a des échéances urgentes ou en retard, ou un anniversaire. Le hub doit être ouvert (un onglet en arrière-plan suffit).', b('notify-test', 'send', 'Tester') + b('notify-off', 'bell-off', 'Désactiver'))
      : row('bell', 'muted', 'Rappels par notification', 'Reçois un rappel par jour pour ce qui est urgent, sans avoir à regarder le hub.', b('notify-on', 'bell-ring', 'Activer', 'btn-primary'));
    const app = standalone() ? row('app-window', 'text-emerald-600 dark:text-emerald-400', 'Application installée', 'Le hub tourne dans sa propre fenêtre et fonctionne sans internet.', '')
      : installEvt ? row('app-window', 'text-indigo-500', 'Installer comme une application', 'Une icône sur le bureau et dans le menu Démarrer, une fenêtre à part, et le hub marche même sans internet.', b('install', 'download', 'Installer', 'btn-primary'))
      : /^https?:$/.test(location.protocol) ? row('app-window', 'muted', 'Installer comme une application', 'Dans Chrome ou Edge : menu ⋮ › « Installer Life & Home Hub » (ou l’icône d’installation dans la barre d’adresse).', '')
      : row('app-window', 'muted', 'Installer comme une application', 'L’installation demande d’ouvrir le hub depuis http://localhost:8765 (commande « npm start » dans le dossier du hub). Attention : à cette adresse, le navigateur garde des données séparées de celles du fichier ouvert en double-clic : passe-les par export puis import.', '');
    return `<div class="grid gap-3">${PUSH.row(row, b)}${PUSH.on() ? '' : notif}${app}<p class="flex items-start gap-2 text-xs muted"><i data-lucide="info" class="mt-0.5 h-3.5 w-3.5 shrink-0"></i>Pour des rappels à heure précise, relie Google Agenda (voir le guide du téléphone).</p></div>`;
  }
  return { check, enable, disable, install, block };
})();

/* ============================================================
   Graphiques
   ============================================================ */
/* Courbes et barres en SVG (remplace Chart.js) : dessinées avec la page, rien à monter ensuite.
   pts : [{ x: libellé, y: nombre, tip: info-bulle }] ; o : { type: 'line' | 'bar', color, goal (ligne pointillée), area, zero (axe depuis 0), label, h (classe de hauteur) } */
const nfTick = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
function niceStep(raw) { const p = 10 ** Math.floor(Math.log10(raw || 1)), f = raw / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; }
function svgChart(pts, o = {}) {
  pts = pts.filter(p => Number.isFinite(p.y)); if (!pts.length) return '';
  const bar = o.type === 'bar', n = pts.length, col = o.color || '#6366f1', goal = Number.isFinite(o.goal) ? o.goal : null;
  const ys = pts.map(p => p.y).concat(goal === null ? [] : [goal]);
  let lo = Math.min(...ys), hi = Math.max(...ys);
  if (bar || o.zero) lo = Math.min(0, lo); else { const pad = (hi - lo) * 0.1 || Math.abs(hi) * 0.05 || 1; lo -= pad; hi += pad; }
  if (hi === lo) hi = lo + 1;
  const step = niceStep((hi - lo) / 3); lo = Math.floor(lo / step + 1e-9) * step; hi = Math.ceil(hi / step - 1e-9) * step;
  const Y = v => +(100 - ((v - lo) / (hi - lo)) * 100).toFixed(2), slot = 100 / n, X = i => +(bar ? (i + 0.5) * slot : n === 1 ? 50 : (i * 100) / (n - 1)).toFixed(2);
  const ticks = []; for (let v = lo; v <= hi + step / 2; v += step) ticks.push(+v.toFixed(6));
  const ns = 'vector-effect="non-scaling-stroke"', grid = ticks.map(v => `<line x1="0" x2="100" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" ${ns} />`).join('');
  let marks = '';
  if (bar) {
    const w = slot * Math.min(0.7, 0.09 * n);
    marks = pts.map((p, i) => `<rect x="${(X(i) - w / 2).toFixed(2)}" y="${Math.min(Y(p.y), Y(0))}" width="${w.toFixed(2)}" height="${Math.abs(Y(0) - Y(p.y)).toFixed(2)}" fill="${col}" fill-opacity=".75" />`).join('');
  } else {
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(p.y)}`).join(' ');
    marks = `${o.area && n > 1 ? `<path d="${line} L${X(n - 1)} 100 L${X(0)} 100 Z" fill="${col}" fill-opacity=".12" />` : ''}<path d="${line}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round" ${ns} />`
      + pts.map((p, i) => (n <= 40 || i === n - 1 ? `<path d="M${X(i)} ${Y(p.y)}h0" stroke="${col}" stroke-width="6" stroke-linecap="round" ${ns} />` : '')).join('');
  }
  const goalLine = goal === null ? '' : `<line x1="0" x2="100" y1="${Y(goal)}" y2="${Y(goal)}" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="5 5" ${ns} />`;
  const hits = pts.map((p, i) => { const a = bar ? i * slot : i ? (X(i - 1) + X(i)) / 2 : 0, b = bar ? (i + 1) * slot : i < n - 1 ? (X(i) + X(i + 1)) / 2 : 100; return `<rect x="${a.toFixed(2)}" y="0" width="${(b - a).toFixed(2)}" height="100" fill="transparent" data-tip="${esc(p.tip || `${p.x} : ${nfTick.format(p.y)}`)}" data-tx="${X(i)}" />`; }).join('');
  const k = Math.min(n, 5), at = new Set(Array.from({ length: k }, (_, j) => (k > 1 ? Math.round((j * (n - 1)) / (k - 1)) : 0)));
  const xs = pts.map((p, i) => at.has(i) ? `<span class="absolute top-0 whitespace-nowrap" style="left:${X(i)}%;transform:translateX(${X(i) < 12 ? '0' : X(i) > 88 ? '-100%' : '-50%'})">${esc(p.x)}</span>` : '').join('');
  return `<div class="chart flex gap-2 text-[11px] muted" role="img" aria-label="${esc(o.label || 'Graphique')}">
    <div class="relative w-8 shrink-0 ${o.h || 'h-40'}">${ticks.map(v => `<span class="absolute right-0 -translate-y-1/2 tabular-nums" style="top:${Y(v)}%">${nfTick.format(v)}</span>`).join('')}</div>
    <div class="min-w-0 flex-1"><div class="relative ${o.h || 'h-40'}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" class="absolute inset-0 h-full w-full overflow-visible"><g class="text-slate-900/[0.07] dark:text-white/[0.07]">${grid}</g>${goalLine}${marks}${hits}</svg>
      <div class="chart-tip pointer-events-none absolute top-0 z-10 hidden whitespace-nowrap rounded-lg bg-slate-900 px-2 py-1 text-[11px] font-semibold text-white shadow-lg dark:bg-pop"></div></div>
    <div class="relative mt-1.5 h-4">${xs}</div></div></div>`;
}
/* Info-bulle : au survol de la souris ou à l'appui du doigt, sur la colonne d'un point */
function chartTip(e) {
  const z = e.target && e.target.closest ? e.target.closest('[data-tip]') : null, box = z && z.closest('.chart');
  document.querySelectorAll('.chart-tip:not(.hidden)').forEach(t => { if (!box || !box.contains(t)) t.classList.add('hidden'); });
  if (!box) return;
  const t = box.querySelector('.chart-tip'), x = +z.dataset.tx;
  t.textContent = z.dataset.tip; t.style.left = x + '%'; t.style.transform = `translate(${x < 15 ? '0' : x > 85 ? '-100%' : '-50%'}, calc(-100% - 6px))`; t.classList.remove('hidden');
}
document.addEventListener('pointerover', chartTip);
