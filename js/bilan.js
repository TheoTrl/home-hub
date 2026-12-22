/* Life & Home Hub : Bilan de la semaine. Chargé par life-home-hub.html, dans l'ordre des fichiers js/. */
'use strict';

/* ============================================================
   Bilan de la semaine : ce qui a été fait (échéances, sport, poids, compléments, courses, sorties)
   et ce qui arrive la semaine suivante. Rappelé sur l'accueil le dimanche et le lundi.
   ============================================================ */
const BILAN = (() => {
  const ic = (n, cls = 'h-4 w-4') => `<i data-lucide="${n}" class="${cls}"></i>`;
  const nf1 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
  const dfDay = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' });
  const dfShort = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric' });
  const SEEN = 'lifehomehub.bilan.vu'; // semaine dont le rappel a été fermé sur cet appareil
  const dayIdx = d => (d.getDay() + 6) % 7;
  /* Semaine (lundi → dimanche) : 0 = celle d'aujourd'hui, -1 = la précédente */
  function weekOf(off) { const mon = addDays(today(), -dayIdx(today()) + 7 * off); return { from: fmt(mon), to: fmt(addDays(mon, 6)) }; }
  const inW = (d, w) => !!d && d >= w.from && d <= w.to;
  const avg = a => (a.length ? sum(a) / a.length : 0);
  const kgOf = p => { const n = +String(p.kg).replace(',', '.'); return Number.isFinite(n) && n > 0 ? n : 0; };
  /* Les chiffres d'une semaine */
  function data(off = 0) {
    const w = weekOf(off), prev = weekOf(off - 1), next = weekOf(off + 1), l = state.life, sp = l.sport, cur = off === 0;
    const done = state.items.flatMap(it => it.history.filter(h => inW(h.date, w)).map(h => ({ it, d: h.date }))).sort((a, b) => a.d.localeCompare(b.d));
    const sessions = sp.hist.filter(h => inW(h.d, w));
    const logged = sp.log.find(x => x.w === w.from), planned = cur ? sp.days.filter(d => d.a.trim()).length : logged ? logged.goal || logged.n : 0;
    const daysDone = cur ? sp.days.filter(d => d.a.trim() && d.done).length : logged ? logged.n : 0;
    const kg = l.poids.filter(p => inW(p.d, w)).map(kgOf).filter(Boolean), kgPrev = l.poids.filter(p => inW(p.d, prev)).map(kgOf).filter(Boolean);
    const upTo = cur ? fmt(today()) : w.to, span = Math.max(1, Math.min(7, Math.round((parse(upTo) - parse(w.from)) / 864e5) + 1));
    return {
      w, next, cur, done, span,
      late: cur ? liveItems().filter(i => statusOf(i) === 'late') : [],
      sport: { sessions, n: Math.max(sessions.length, daysDone), planned, min: sum(sessions.map(h => h.min)), sets: sum(sessions.map(h => h.sets.length)), pr: [...new Set(sessions.flatMap(h => h.pr))] },
      poids: { avg: avg(kg), n: kg.length, delta: kg.length && kgPrev.length ? avg(kg) - avg(kgPrev) : null },
      habits: l.habits.filter(h => h.t.trim()).map(h => { const n = h.log.filter(d => inW(d, w)).length, days = Array.from({ length: span }, (_, i) => fmt(addDays(parse(w.from), i))).filter(d => HABITS.due(h, d) && (!h.since || d >= h.since) && (d !== fmt(today()) || h.log.includes(d))); return { t: h.t, n, of: Math.max(n, days.length) }; }).filter(h => h.of),
      supps: l.supps.map(s => ({ t: s.t, n: s.log.filter(d => inW(d, w)).length })),
      bought: l.shopping.filter(i => i.done && inW(i.d, w)).length,
      outings: l.outings.filter(o => o.done && inW(o.d, w)), seen: l.people.filter(p => inW(p.last, w)),
      coming: liveItems().filter(i => isReminder(i) && inW(i.nextDate, next)).sort((a, b) => a.nextDate.localeCompare(b.nextDate)),
      birthdays: LIFE.birthdays(21).filter(b => inW(b.date, next)),
      plan: cur ? sp.days.map((d, i) => ({ i, a: d.a.trim() })).filter(x => x.a) : [],
    };
  }
  const habitPct = b => Math.round((100 * sum(b.habits.map(h => h.n))) / sum(b.habits.map(h => h.of)));
  /* Une phrase pour tout dire (aussi pour la notification) */
  function sentence(b) {
    const s = [b.done.length && `${b.done.length} échéance${pl(b.done.length)} faite${pl(b.done.length)}`, b.sport.n && `${b.sport.n} séance${pl(b.sport.n)} de sport`, b.habits.length && `habitudes tenues à ${habitPct(b)} %`,
      b.poids.delta !== null && Math.abs(b.poids.delta) >= 0.05 && `${b.poids.delta < 0 ? '−' : '+'}${nf1.format(Math.abs(b.poids.delta))} kg`, b.sport.pr.length && `${b.sport.pr.length} record${pl(b.sport.pr.length)}`].filter(Boolean);
    return s.length ? cap(s.join(', ')) + '.' : 'Une semaine calme : rien de noté pour l’instant.';
  }
  const tileStat = (icon, tone, label, value, sub = '') => `<div class="card flex items-center gap-3 p-3"><span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl ${TONES[tone]}">${ic(icon, 'h-5 w-5')}</span><div class="min-w-0"><p class="text-[11px] font-semibold uppercase tracking-wide muted">${label}</p><p class="truncate text-lg font-extrabold tabular-nums">${value}</p>${sub ? `<p class="truncate text-[11px] muted">${sub}</p>` : ''}</div></div>`;
  const li = (icon, t, sub = '', right = '') => `<li class="ligne pr-3"><span class="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-900/[0.05] dark:bg-white/[0.06]">${ic(icon)}</span><div class="min-w-0 flex-1"><p class="truncate text-sm font-semibold">${t}</p>${sub ? `<p class="truncate text-xs muted">${sub}</p>` : ''}</div>${right}</li>`;
  const when = d => esc(cap(dfShort.format(parse(d))));

  function view() {
    const off = ui.bilanOff === -1 ? -1 : 0, b = data(off), w = b.w;
    const supps = b.supps.filter(s => s.t.trim()), suppPct = supps.length ? Math.round((sum(supps.map(s => s.n)) / (supps.length * b.span)) * 100) : null;
    const tabs = `<div class="choix max-w-md" role="group" aria-label="Semaine affichée">${[[0, 'Cette semaine'], [-1, 'Semaine dernière']].map(([k, x]) => `<button type="button" class="${k === off ? 'on' : ''}" data-action="bilan" data-value="${k}" aria-pressed="${k === off}">${x}</button>`).join('')}</div>`;
    const head = `<section class="card mb-4 p-4 sm:p-5">${panelHead('sparkles', 'violet', `Semaine du ${esc(dfDay.format(parse(w.from)))} au ${esc(dfDay.format(parse(w.to)))}`, b.cur ? 'En cours : le bilan se complète jusqu’à dimanche soir' : 'Semaine terminée')}<p class="text-[15px] font-semibold">${esc(sentence(b))}</p></section>`;
    const tiles = `<div class="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
      ${tileStat('circle-check', 'emerald', 'Échéances', b.done.length, b.late.length ? `${b.late.length} en retard` : 'faites')}
      ${tileStat('dumbbell', 'sky', 'Sport', b.sport.planned ? `${b.sport.n}/${b.sport.planned}` : b.sport.n, b.sport.min ? `${b.sport.min} min` : 'séances')}
      ${tileStat('scale', 'teal', 'Poids', b.poids.n ? `${nf1.format(b.poids.avg)} kg` : '—', b.poids.delta === null ? (b.poids.n ? 'moyenne' : 'aucune pesée') : `${b.poids.delta <= 0 ? '−' : '+'}${nf1.format(Math.abs(b.poids.delta))} kg / semaine d’avant`)}
      ${b.habits.length ? tileStat('flame', 'orange', 'Habitudes', `${habitPct(b)} %`, suppPct === null ? 'des jours prévus' : `compléments : ${Math.min(100, suppPct)} %`) : tileStat('pill', 'amber', 'Compléments', suppPct === null ? '—' : `${Math.min(100, suppPct)} %`, suppPct === null ? 'aucun suivi' : 'des prises')}
      ${tileStat('shopping-cart', 'orange', 'Courses', b.bought, `article${pl(b.bought)} acheté${pl(b.bought)}`)}
      ${tileStat('heart-handshake', 'violet', 'Vie perso', b.outings.length + b.seen.length, `sortie${pl(b.outings.length)} et proche${pl(b.seen.length)}`)}</div>`;
    const doneList = b.done.length ? lineGroup('Échéances faites', b.done.length, b.done.slice(0, 12).map(x => li('circle-check', esc(x.it.title), `${when(x.d)} · ${esc(CATS[x.it.cat] ? CATS[x.it.cat].label : '')}`))) : '';
    const sport = b.sport.sessions.length ? lineGroup('Séances de sport', b.sport.sessions.length, b.sport.sessions.map(h => li('dumbbell', esc(h.t), `${when(h.d)} · ${h.min} min · ${h.sets.length} série${pl(h.sets.length)}`, h.pr.length ? `<span class="pill bg-amber-500/15 text-amber-700 dark:text-amber-300">${ic('trophy', 'h-3 w-3')}${h.pr.length}</span>` : ''))) : '';
    const suppList = supps.length ? `<section class="mb-5"><h2 class="titre-g">Compléments</h2><div class="card space-y-2 p-4">${supps.map(s => `<div class="grid grid-cols-[minmax(0,1fr)_7rem_2.5rem] items-center gap-3 text-sm"><span class="truncate">${esc(s.t)}</span><span class="h-2 overflow-hidden rounded-full bg-slate-900/5 dark:bg-white/[0.06]"><span class="block h-full rounded-full ${s.n >= b.span ? 'bg-emerald-500' : 'bg-amber-500'}" style="width:${Math.round((Math.min(s.n, b.span) / b.span) * 100)}%"></span></span><span class="text-right tabular-nums muted">${s.n}/${b.span}</span></div>`).join('')}</div></section>` : '';
    const habits = b.habits.length ? `<section class="mb-5"><h2 class="titre-g">Habitudes</h2><div class="card space-y-2 p-4">${b.habits.map(h => `<div class="grid grid-cols-[minmax(0,1fr)_7rem_2.5rem] items-center gap-3 text-sm"><span class="truncate">${esc(h.t)}</span><span class="h-2 overflow-hidden rounded-full bg-slate-900/5 dark:bg-white/[0.06]"><span class="block h-full rounded-full bg-emerald-500" style="width:${Math.round((100 * h.n) / h.of)}%"></span></span><span class="text-right tabular-nums muted">${h.n}/${h.of}</span></div>`).join('')}</div></section>` : '';
    const vie = b.outings.length || b.seen.length ? lineGroup('Vie perso', b.outings.length + b.seen.length, [...b.outings.map(o => li('party-popper', esc(o.t || 'Sortie'), when(o.d))), ...b.seen.map(p => li('user-round-check', `Vu : ${esc(p.name)}`, when(p.last)))]) : '';
    const late = b.late.length ? lineGroup('Encore en retard', b.late.length, b.late.slice(0, 8).map(i => lineItem(i)), 'text-red-600 dark:text-red-400') : '';
    const coming = [...b.coming.slice(0, 8).map(i => lineItem(i)), ...b.plan.map(x => li('dumbbell', esc(x.a), `${esc(['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'][x.i])} · séance prévue`)), ...b.birthdays.map(x => li('cake', esc(LIFE.bdayTitle(x)), when(x.date)))];
    const nextBox = off === 0 ? (coming.length ? lineGroup('La semaine prochaine', coming.length, coming) : `<section class="mb-5"><h2 class="titre-g">La semaine prochaine</h2>${smallEmpty('calendar-check', 'Rien de prévu pour l’instant', 'Profite, ou avance un projet.')}</section>`) : '';
    return `${tabs}${head}${tiles}<div class="grid items-start gap-x-6 lg:grid-cols-2"><div class="min-w-0">${doneList}${sport}${late}</div><div class="min-w-0">${habits}${suppList}${vie}${nextBox}</div></div>`;
  }
  /* Rappel en tête de l'accueil : le dimanche (semaine en cours) et le lundi (semaine passée), jusqu'à ce qu'on le ferme */
  function teaser() {
    const di = dayIdx(today()); if (di !== 6 && di !== 0) return '';
    const off = di === 6 ? 0 : -1, w = weekOf(off); let seen = '';
    try { seen = localStorage.getItem(SEEN) || ''; } catch (e) {}
    if (seen === w.from) return '';
    return `<section class="card mb-5 flex items-center gap-3 p-4">${ic('sparkles', 'h-5 w-5 shrink-0 text-violet-500')}<button type="button" class="min-w-0 flex-1 text-left" data-action="bilan" data-value="${off}"><p class="font-bold">Ton bilan de la semaine est prêt</p><p class="truncate text-sm muted">${esc(sentence(data(off)))}</p></button>
      <button type="button" class="icon-btn h-9 w-9 shrink-0" data-action="bilan-vu" data-value="${w.from}" aria-label="Fermer le rappel">${ic('x')}</button></section>`;
  }
  const seen = from => { try { localStorage.setItem(SEEN, String(from).slice(0, 10)); } catch (e) {} };
  return { view, data, sentence, teaser, seen, weekOf };
})();
