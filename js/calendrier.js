/* Life & Home Hub : Calendrier. Chargé par life-home-hub.html, dans l'ordre des fichiers js/. */
'use strict';

/* ============================================================
   Calendrier
   « Mois » : une grille du lundi au dimanche (échéances, étapes, sorties, anniversaires, salons, voyages, séances des
   14 prochains jours ; avant aujourd'hui, ce qui a été fait) et le détail du jour choisi. « Année » : les douze mois à venir.
   ui.month = décalage en mois (0 : ce mois-ci, -12 à 11), ui.calDay = jour choisi, ui.cal = « mois » ou « annee ».
   ============================================================ */
const CAL = (() => {
  const ic = (n, cls = 'h-4 w-4') => `<i data-lucide="${n}" class="${cls}"></i>`;
  const DAYS = ['Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.', 'Dim.'], MIN = -12, MAX = 11;
  const clamp = n => Math.min(MAX, Math.max(MIN, n | 0));

  /* Les semaines entières d'un mois et ce qui tombe chaque jour. « late » : en retard, « done » : déjà fait */
  function data(off) {
    const T = today(), first = new Date(T.getFullYear(), T.getMonth() + off, 1), last = new Date(T.getFullYear(), T.getMonth() + off + 1, 0), from = addDays(first, -((first.getDay() + 6) % 7));
    const days = Array.from({ length: Math.ceil((daysBetween(from, last) + 1) / 7) * 7 }, (_, i) => { const x = addDays(from, i); return { d: fmt(x), n: x.getDate(), in: x.getMonth() === first.getMonth(), evs: [] }; });
    const by = new Map(days.map(x => [x.d, x])), put = (d, e) => { const x = by.get(d); if (x) x.evs.push(e); };
    if (!ui.q.trim()) LIFE.calendar(days[0].d, days[days.length - 1].d).forEach((evs, d) => evs.forEach(e => put(d, e)));
    const items = scoped(null).filter(i => !i.archived);
    buildProjection(items).forEach(b => b.events.forEach(e => put(fmt(e.date), { it: e.it, late: e.late, next: e.late || fmt(e.date) === e.it.nextDate })));
    scoped(null).forEach(it => it.history.forEach(h => put(h.date, { it, done: true })));
    days.forEach(x => x.evs.sort((a, b) => !!b.late - !!a.late || !!a.done - !!b.done));
    return { first, days };
  }
  const colOf = e => (e.late ? (isDark() ? '#f87171' : '#dc2626') : LIFE.evCol(e)), titleOf = e => (e.it ? esc(e.it.title) : e.t);

  /* Une ligne du détail ; dated : la liste du mois entier rappelle le jour */
  function line(e, d, dated) {
    const right = dated ? sideText(dfDM.format(parse(d))) : '';
    if (!e.it) return LIFE.evLine({ ...e, side: right });
    if (e.done) return `<li class="ligne pr-3" data-action="edit" data-id="${e.it.id}" tabindex="0"><span class="grid h-8 w-8 shrink-0 place-items-center rounded-lg ${TONES.emerald}">${ic('check')}</span><div class="min-w-0 flex-1">${lineTitle(esc(e.it.title))}<div class="text-[13px] leading-snug muted">Fait</div></div>${right}</li>`;
    const sub = e.late ? null : `<span class="muted">${[e.next && e.it.time && hourText(e.it.time), CATS[e.it.cat].short, e.it.asset && esc(e.it.asset)].filter(Boolean).join(' · ')}</span>`;
    return lineItem(e.it, { sub, right, tick: !!e.next });
  }
  function detail(m) {
    const d = ui.calDay, x = d && m.days.find(y => y.d === d), T = fmt(today());
    if (!x) {
      const all = m.days.filter(y => y.in).flatMap(y => y.evs.filter(e => !e.done || y.d < T).map(e => [e, y.d]));
      return all.length ? lineGroup(cap(dfMonthOnly.format(m.first)), `${all.length} date${pl(all.length)}`, all.slice(0, 40).map(([e, k]) => line(e, k, true))) : `<h2 class="titre-g">${cap(dfMonthOnly.format(m.first))}</h2>${smallEmpty('sun', 'Mois calme', 'Rien de noté pour l’instant.')}`;
    }
    const n = daysUntil(d), when = n === 0 ? 'aujourd’hui' : n === 1 ? 'demain' : n === -1 ? 'hier' : n > 0 ? `dans ${humanDur(n)}` : `il y a ${humanDur(-n)}`;
    return `<section id="cal-jour"><div class="mb-2 flex items-center gap-2 px-1"><h2 class="min-w-0 flex-1 text-base font-extrabold leading-snug tracking-tight">${cap(dfDayLong.format(parse(d)))}<span class="block text-[13px] font-semibold tracking-normal muted">${cap(when)}</span></h2></div>
      ${x.evs.length ? `<ul class="card groupe mb-3 overflow-hidden">${x.evs.map(e => line(e, d)).join('')}</ul>` : `<p class="card mb-3 px-4 py-5 text-sm muted">${d < T ? 'Rien de noté ce jour-là.' : 'Rien de prévu ce jour-là.'}</p>`}
      ${d >= T ? `<div class="mb-5 flex gap-2"><button type="button" class="btn btn-soft min-h-[44px] flex-1 px-2" data-action="cal" data-value="add:${d}">${ic('calendar-plus')}Échéance</button><button type="button" class="btn btn-soft min-h-[44px] flex-1 px-2" data-action="cal" data-value="sortie:${d}">${ic('calendar-heart')}Sortie</button></div>` : ''}</section>`;
  }
  function month() {
    const off = clamp(ui.month), T = fmt(today()); ui.month = off;
    if (ui.calDay === undefined || ui.calDay === null) ui.calDay = off === 0 ? T : '';
    const m = data(off), all = m.days.filter(x => x.in).flatMap(x => x.evs), done = all.filter(e => e.done).length, left = all.length - done;
    const chip = e => `<span class="hidden w-full items-start gap-0.5 rounded-md px-1 py-0.5 text-xs font-semibold leading-snug lg:flex" style="background:${hexA(colOf(e), 0.15)}">${e.done ? `<span class="shrink-0 pt-0.5 text-emerald-600 dark:text-emerald-400">${ic('check', 'h-3 w-3')}</span>` : ''}<span class="line-clamp-2 min-w-0 hyphens-auto [overflow-wrap:break-word] ${e.done ? 'muted' : ''}">${titleOf(e)}</span></span>`;
    const cell = x => {
      const now = x.d === T, on = x.d === ui.calDay, n = x.evs.length, max = n > 3 ? 2 : 3;
      return `<button type="button" class="flex min-h-[3.4rem] min-w-0 flex-col items-center gap-1 rounded-xl p-1 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 lg:min-h-[6.6rem] lg:items-stretch lg:p-1.5 ${on ? 'bg-indigo-500/15 ring-2 ring-indigo-500/60' : `hover:bg-slate-900/[0.05] dark:hover:bg-white/[0.07] ${x.in ? 'lg:bg-slate-900/[0.025] lg:dark:bg-white/[0.03]' : ''}`}" data-action="cal" data-value="day:${x.d}" aria-pressed="${on}" aria-label="${cap(dfDayLong.format(parse(x.d)))}${n ? `, ${n} chose${pl(n)}` : ''}"><span class="grid h-7 min-w-[1.75rem] place-items-center rounded-full text-sm font-bold tabular-nums lg:self-start ${now ? 'bg-indigo-600 text-on' : x.in ? '' : 'font-medium muted'}">${x.n}</span>
        ${x.evs.slice(0, max).map(chip).join('')}${n > 3 ? `<span class="hidden px-1.5 text-xs font-semibold muted lg:block">+ ${n - 2}</span>` : ''}<span class="flex h-1.5 gap-[3px] lg:hidden">${x.evs.slice(0, 4).map(e => `<i class="h-1.5 w-1.5 rounded-full ${e.done ? 'opacity-40' : ''}" style="background:${colOf(e)}"></i>`).join('')}</span></button>`;
    };
    const go = (v, icon, label, dis) => `<button type="button" class="icon-btn disabled:opacity-25" data-action="cal" data-value="go:${v}" aria-label="${label}" title="${label}" ${dis ? 'disabled' : ''}>${ic(icon, 'h-5 w-5')}</button>`;
    return `<div class="grid items-start gap-x-6 gap-y-5 xl:grid-cols-[minmax(0,1fr)_21rem]"><section class="card min-w-0 p-3 sm:p-4">
        <div class="mb-3 flex items-center gap-1"><div class="min-w-0 flex-1 pl-1.5"><h2 class="truncate text-lg font-extrabold leading-tight tracking-tight">${cap(dfMonth.format(m.first))}</h2><p class="text-[13px] muted">${[left && `${left} à venir`, done && `${done} faite${pl(done)}`].filter(Boolean).join(' · ') || 'Rien de noté'}</p></div>${off ? '<button type="button" class="btn btn-ghost px-2.5 text-[13px]" data-action="cal" data-value="go:0">Ce mois-ci</button>' : ''}${go(-1, 'chevron-left', 'Mois précédent', off <= MIN)}${go(1, 'chevron-right', 'Mois suivant', off >= MAX)}</div>
        <div class="grid grid-cols-7 gap-0.5 lg:gap-1">${DAYS.map(x => `<span class="pb-1 text-center text-xs font-semibold muted lg:pl-2.5 lg:text-left">${x}</span>`).join('')}${m.days.map(cell).join('')}</div></section>
      <div class="min-w-0">${detail(m)}</div></div>`;
  }

  /* Calendrier annuel : les douze mois d'un coup d'œil, puis le détail du mois choisi */
  function year() {
    const proj = buildProjection(scoped(null).filter(i => !i.archived));
    const life = ui.cat === 'all' && !ui.q.trim(), T = fmt(today());
    const months = proj.map(b => {
      const last = fmt(new Date(b.date.getFullYear(), b.date.getMonth() + 1, 0));
      return [...b.events.map(e => ({ ...e, d: e.late ? '' : fmt(e.date) })), ...(life ? LIFE.between(fmt(b.date) < T ? T : fmt(b.date), last) : [])].sort((x, y) => x.d.localeCompare(y.d));
    });
    const max = Math.max(1, ...months.map(m => m.length)), sel = Math.min(11, Math.max(0, ui.month | 0)), evs = months[sel];
    const cell = (b, i) => { const n = months[i].length, on = i === sel; return `<button type="button" class="relative flex min-h-[5.25rem] flex-col justify-between overflow-hidden rounded-2xl border p-3 text-left transition ${on ? 'border-indigo-500 ring-2 ring-indigo-500/50' : 'border-transparent hover:border-indigo-500/40'}" style="background:rgb(var(--a5) / ${(n ? 0.08 + 0.34 * n / max : 0.04).toFixed(2)})" data-action="month" data-value="${i}" aria-pressed="${on}" aria-label="${cap(dfMonth.format(b.date))}, ${n} date${pl(n)}"><span class="text-[13px] font-bold">${cap(dfMonthOnly.format(b.date))}${b.date.getMonth() === 0 ? ` ${b.date.getFullYear()}` : ''}</span><span class="text-2xl font-extrabold leading-none tabular-nums">${n || '<span class="text-base font-semibold muted">–</span>'}</span></button>`; };
    const evRow = e => (e.it ? lineItem(e.it, { sub: e.late ? null : `<span class="muted">${[cap(dfWeekday.format(e.date)), e.it.asset && esc(e.it.asset)].filter(Boolean).join(' · ')}</span>`, right: e.late ? '' : sideText(dfDM.format(e.date)), tick: e.late || fmt(e.date) === e.it.nextDate })
      : `<li class="ligne pr-3" data-action="nav" data-view="${e.view}" ${e.recap ? `data-recap="${esc(e.recap)}"` : ''} tabindex="0"><span class="grid h-8 w-8 shrink-0 place-items-center rounded-lg ${TONES[e.tone]}"><i data-lucide="${e.icon}" class="h-4 w-4"></i></span><div class="min-w-0 flex-1">${lineTitle(e.t)}<div class="text-[13px] leading-snug muted">${[cap(dfWeekday.format(parse(e.d))), e.sub].filter(Boolean).join(' · ')}</div></div>${sideText(dfDM.format(parse(e.d)))}</li>`);
    return `<div class="mb-5">${catChips()}</div>
    <div class="grid items-start gap-6 xl:grid-cols-2"><div class="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-2.5">${proj.map(cell).join('')}</div>
    <div>${evs.length ? lineGroup(cap(dfMonth.format(proj[sel].date)), `${evs.length} date${pl(evs.length)}`, evs.map(evRow)) : `<h2 class="titre-g">${cap(dfMonth.format(proj[sel].date))}</h2>${smallEmpty('sun', 'Mois calme', 'Rien de prévu pour l’instant.')}`}</div></div>`;
  }

  function view() {
    const mode = ui.cal === 'annee' ? 'annee' : 'mois';
    const seg = `<div class="choix !mb-0 w-full sm:w-64" role="group" aria-label="Affichage du calendrier">${[['mois', 'Mois'], ['annee', 'Année']].map(([k, t]) => `<button type="button" class="${mode === k ? 'on' : ''}" data-action="cal" data-value="mode:${k}" aria-pressed="${mode === k}">${t}</button>`).join('')}</div>`;
    const search = ui.q.trim() ? `<div class="flex flex-wrap items-center gap-2 text-sm muted">${ic('search')}Filtré sur « <span class="font-semibold text-slate-900 dark:text-white">${esc(ui.q)}</span> »<button type="button" class="btn btn-ghost px-2 py-1 text-xs" data-action="clear-search">Effacer</button></div>` : '';
    return `<div class="mb-4 flex flex-wrap items-center gap-3">${seg}${search}</div>${mode === 'annee' ? year() : month()}`;
  }
  /* Boutons du calendrier : « mode:annee », « go:1 », « day:2026-12-24 », « add:… », « sortie:… » */
  function on(v) {
    const [act, x] = v.split(':');
    if (act === 'add') return openForm(null, defaultCat(), { date: x });
    if (act === 'sortie') { nav('loisirs'); setTimeout(() => LIFE.newOuting(x), 60); return; }
    if (act === 'mode') { ui.cal = x; ui.cat = 'all'; ui.calDay = null; if (x === 'annee') ui.month = Math.max(0, ui.month); }
    if (act === 'go') { ui.month = +x ? clamp(ui.month + +x) : 0; ui.calDay = null; }
    if (act === 'day') ui.calDay = ui.calDay === x ? '' : x;
    const y = fEl('main').scrollTop; renderView(); fEl('main').scrollTop = y;
    const back = fEl('view').querySelector(`[data-action="cal"][data-value="${v}"]:not(:disabled)`); if (back) back.focus({ preventScroll: true });
    // sur téléphone, le détail est sous la grille : on le fait voir
    if (act === 'day' && ui.calDay) { const s = fEl('cal-jour'); if (s && s.getBoundingClientRect().bottom > innerHeight - 90) s.scrollIntoView({ block: 'end', behavior: 'smooth' }); }
  }
  return { view, on, data, clamp };
})();
