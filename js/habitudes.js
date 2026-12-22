/* Life & Home Hub : Habitudes. Chargé par life-home-hub.html, dans l'ordre des fichiers js/. */
'use strict';

/* ============================================================
   Habitudes quotidiennes
   life.habits : { id, t, j, since, log } ; j = jours prévus (« 0123456 », 0 = lundi), log = jours faits (400 au plus).
   Un appui coche la journée. Un jour non prévu n'interrompt jamais la série, ni aujourd'hui tant qu'il n'est pas fini.
   Les compléments s'affichent à côté : ils restent dans life.supps (LIFE.suppLine).
   ============================================================ */
const HABITS = (() => {
  const ALL = '0123456', SEM = '01234', WE = '56', WEEKS = 12;
  const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
  const IDEAS = [['Boire 1,5 L d’eau', /\beau\b/], ['Lire 10 minutes', /\blire\b|lecture/], ['Marcher 30 minutes', /march/], ['S’étirer 5 minutes', /etir/], ['Méditer 5 minutes', /medit/], ['Me coucher avant 23 h', /couch|dormir/], ['Pas d’écran au lit', /ecran/]]; // texte, et ce qui montre que c'est déjà suivi
  const dfMon = new Intl.DateTimeFormat('fr-FR', { month: 'short' });
  const ic = (n, cls = 'h-4 w-4') => `<i data-lucide="${n}" class="${cls}"></i>`;
  const list = () => state.life.habits, get = id => list().find(h => h.id === id);
  const wd = d => String((parse(d).getDay() + 6) % 7), due = (h, d) => h.j.includes(wd(d));
  const editing = new Set(), opened = new Set();
  const make = (t, j = ALL) => ({ id: uid(), t: String(t).slice(0, 80), j, since: fmt(today()), log: [] });
  const daysText = j => (j === ALL ? 'tous les jours' : j === SEM ? 'en semaine' : j === WE ? 'le week-end' : [...j].map(i => DAYS[i].toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' et $1'));

  /* Série en cours, meilleure série, part des jours prévus tenus sur 30 jours (null tant qu'il n'y a rien à compter) */
  function stats(h) {
    const T = fmt(today()), did = new Set(h.log), start = [h.since, h.log[0]].filter(Boolean).sort()[0] || T, from30 = fmt(addDays(today(), -29));
    let now = 0, best = 0, n = 0, of = 0;
    for (let d = parse(start), k = 0; fmt(d) <= T && k < 1500; d = addDays(d, 1), k++) {
      const x = fmt(d), ok = did.has(x), plan = due(h, x);
      if (ok) best = Math.max(best, ++now); else if (plan && x !== T) now = 0;
      if (x >= from30 && (ok || (plan && x !== T))) { of++; if (ok) n++; }
    }
    return { now, best, pct: of ? Math.round((100 * n) / of) : null };
  }
  const times = (h, n) => (h.j === ALL ? `${n} jour${pl(n)}` : `${n} fois`);
  /* Coche ou décoche un jour ; un cap franchi se fête */
  function set(id, d, on) {
    const h = get(id); if (!h || !ISO.test(d) || d > fmt(today())) return;
    const was = stats(h).now;
    h.log = h.log.filter(x => x !== d); if (on) h.log = [...h.log, d].sort().slice(-400);
    const now = stats(h).now, cap_ = [365, 100, 30, 7].find(n => was < n && now >= n);
    if (on && cap_) toast(`${times(h, now)} d’affilée !`, h.t);
    LIFE.refresh();
  }
  /* « Lire 10 min en semaine », « Courir lundi et jeudi » → le nom et les jours prévus */
  function read(text) {
    let t = ' ' + String(text ?? '').replace(/\s+/g, ' ').trim() + ' ', j = '';
    t = t.replace(/ (?:tous les jours|chaque jour|quotidien(?:ne(?:ment)?)?)(?=[ ,])/i, () => { j = ALL; return ' '; })
      .replace(/ (?:en|la|chaque) semaine(?=[ ,])/i, () => { j += SEM; return ' '; })
      .replace(/ (?:(?:le|les|chaque) )?week-?ends?(?=[ ,])/i, () => { j += WE; return ' '; })
      .replace(/(?:,| et)?(?: (?:le|les|tous les|chaque))? (lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)s?(?=[ ,])/gi, (m, d) => { j += DAYS.findIndex(x => x.toLowerCase() === d.toLowerCase()); return ' '; });
    const name = t.replace(/\s+/g, ' ').trim().replace(/[\s,;:-]+$/, '');
    return { t: cap(name || String(text ?? '').trim()).slice(0, 80), j: [...new Set(j)].sort().join('') || ALL };
  }

  /* ---------- Affichage ---------- */
  const round = (h, d) => `<label class="rond"><input type="checkbox" data-habit="${esc(h.id)}" ${h.log.includes(d) ? 'checked' : ''} aria-label="${esc(h.t || 'Habitude')} : fait aujourd’hui" /></label>`;
  const streak = (h, s = stats(h)) => (s.now > 1 ? `<span class="${s.now >= 7 ? 'font-semibold text-emerald-700 dark:text-emerald-400' : ''}">${times(h, s.now)} d’affilée</span>` : s.best > 1 ? `Record : ${times(h, s.best)}` : cap(daysText(h.j)));
  const todays = () => { const T = fmt(today()); return list().filter(h => due(h, T) || h.log.includes(T)); };
  /* Lignes pour l'accueil : ce qui est prévu aujourd'hui, puis les compléments */
  function home() {
    const T = fmt(today()), hs = todays(), sp = LIFE.supps(), left = hs.filter(h => !h.log.includes(T)).length + sp.filter(s => !s.log.includes(T)).length, n = hs.length + sp.length;
    const row = h => `<li class="flex min-h-[2.75rem] items-center gap-2"><div class="min-w-0 flex-1">${lineTitle(`<span class="${h.log.includes(T) ? 'fait' : ''}">${esc(h.t || 'Sans nom')}</span>`)}<p class="truncate text-[13px] leading-snug muted">${streak(h)}</p></div><span class="-mr-2">${round(h, T)}</span></li>`;
    return { n, left, html: hs.map(row).join('') + sp.map(LIFE.suppLine).join('') };
  }
  /* Douze semaines en petits carrés : une colonne par semaine, du lundi au dimanche */
  function grid(h) {
    const T = fmt(today()), mon = addDays(today(), -((today().getDay() + 6) % 7) - 7 * (WEEKS - 1)), did = new Set(h.log), start = [h.since, h.log[0]].filter(Boolean).sort()[0] || T;
    let n = 0, last = '';
    const cols = Array.from({ length: WEEKS }, (_, w) => {
      const first = addDays(mon, 7 * w), m = dfMon.format(first), label = m !== last ? m : ''; last = m;
      return `<div class="min-w-0 flex-1 space-y-1"><p class="h-4 overflow-visible whitespace-nowrap text-[11px] font-semibold leading-4 muted">${label}</p>${Array.from({ length: 7 }, (_, i) => {
        const d = fmt(addDays(first, i)), ok = did.has(d); if (ok) n++;
        return `<div class="aspect-square w-full rounded-[4px] ${d > T ? '' : ok ? 'bg-emerald-500' : d >= start && due(h, d) && d !== T ? 'bg-slate-900/[0.13] dark:bg-white/[0.14]' : 'bg-slate-900/[0.05] dark:bg-white/[0.05]'} ${d === T ? 'ring-2 ring-indigo-500/70' : ''}" title="${esc(cap(dfDayLong.format(parse(d))))}${ok ? ' : fait' : ''}"></div>`; }).join('')}</div>`;
    }).join('');
    return `<div class="flex max-w-sm gap-1" role="img" aria-label="${n} jour${pl(n)} fait${pl(n)} sur les ${WEEKS} dernières semaines">${cols}</div>`;
  }
  /* Les sept derniers jours, à corriger d'un appui */
  function week(h) {
    const T = today();
    return `<div class="grid max-w-sm grid-cols-7 gap-1">${Array.from({ length: 7 }, (_, i) => { const x = addDays(T, i - 6), d = fmt(x), ok = h.log.includes(d); return `<button type="button" class="flex min-h-[3.5rem] flex-col items-center gap-1 rounded-xl py-1 transition hover:bg-slate-900/[0.04] focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60 dark:hover:bg-white/[0.05]" data-habit-day="${esc(h.id)}" data-d="${d}" aria-pressed="${ok}" aria-label="${cap(dfDayLong.format(x))}"><span class="text-xs font-semibold muted">${i === 6 ? 'Auj.' : DAYS[wd(d)].slice(0, 3) + '.'}</span><span class="grid h-8 w-8 place-items-center rounded-full text-xs font-bold ${ok ? 'bg-emerald-500 text-white' : due(h, d) ? 'border-2 border-slate-400/70' : 'bg-slate-900/[0.05] muted dark:bg-white/[0.06]'}">${ok ? ic('check') : x.getDate()}</span></button>`; }).join('')}</div>`;
  }
  function form(h) {
    const preset = (j, t) => `<button type="button" class="fchip ${h.j === j ? 'on' : ''}" data-habit-j="${j}" data-id="${esc(h.id)}" aria-pressed="${h.j === j}">${t}</button>`;
    return `<li class="p-3.5 sm:p-4"><label class="block"><span class="label">Habitude</span><input class="input" data-life="habits.${esc(h.id)}.t" value="${esc(h.t)}" maxlength="80" placeholder="Lire 10 minutes, marcher…" enterkeyhint="done" /></label>
      <p class="label mt-3">Jours prévus</p><div class="grid max-w-sm grid-cols-7 gap-1.5">${DAYS.map((d, i) => { const on = h.j.includes(i); return `<button type="button" class="h-10 rounded-xl text-[13px] font-bold transition ${on ? 'bg-indigo-600 text-on' : 'bg-slate-900/[0.05] dark:bg-white/[0.06]'}" data-habit-d="${i}" data-id="${esc(h.id)}" aria-pressed="${on}" aria-label="${d}">${d.slice(0, 2)}</button>`; }).join('')}</div>
      <div class="mt-2 flex flex-wrap gap-1.5">${preset(ALL, 'Tous les jours')}${preset(SEM, 'En semaine')}${preset(WE, 'Le week-end')}</div>
      <div class="mt-4 flex items-center justify-between gap-2"><button type="button" class="btn btn-ghost px-2.5 !text-red-600 dark:!text-red-400" data-life-del="habits.${esc(h.id)}">${ic('trash-2')}Supprimer</button><button type="button" class="btn btn-primary" data-habit-edit="${esc(h.id)}">${ic('check')}Terminé</button></div></li>`;
  }
  function row(h) {
    if (editing.has(h.id)) return form(h);
    const T = fmt(today()), s = stats(h), open = opened.has(h.id), on = h.log.includes(T), tile = (v, t) => `<div class="min-w-0"><p class="text-xl font-extrabold leading-tight tabular-nums">${v}</p><p class="text-xs muted">${t}</p></div>`;
    return `<li><div class="ligne"><span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl ${TONES[s.now >= 7 ? 'emerald' : s.now > 1 ? 'orange' : 'indigo']} text-sm font-extrabold tabular-nums">${s.now > 1 ? s.now : ic('flame', 'h-[18px] w-[18px]')}</span><button type="button" class="flex min-h-[2.75rem] min-w-0 flex-1 items-center gap-2 text-left" data-habit-open="${esc(h.id)}" aria-expanded="${open}"><span class="min-w-0 flex-1"><span class="block text-[15px] font-semibold leading-snug [overflow-wrap:anywhere] ${on ? 'fait' : ''}">${esc(h.t || 'Sans nom')}</span><span class="block text-[13px] leading-snug muted">${due(h, T) || on ? streak(h, s) : `Pas aujourd’hui · ${daysText(h.j)}`}</span></span><span class="shrink-0 muted transition ${open ? 'rotate-180' : ''}">${ic('chevron-down')}</span></button>${round(h, T)}</div>
      ${open ? `<div class="space-y-4 px-4 pb-4 pt-1"><div class="grid max-w-sm grid-cols-3 gap-3">${tile(s.now, 'd’affilée')}${tile(s.best, 'meilleure série')}${tile(s.pct === null ? '–' : `${s.pct} %`, 'sur 30 jours')}</div>${week(h)}${grid(h)}<button type="button" class="btn btn-soft" data-habit-edit="${esc(h.id)}">${ic('pencil')}Modifier</button></div>` : ''}</li>`;
  }
  function view() {
    const T = fmt(today()), hs = todays(), rest = list().filter(h => !hs.includes(h)), sp = LIFE.supps(), done = hs.filter(h => h.log.includes(T)).length;
    const have = new Set(list().map(h => norm(h.t).trim())), goals = state.life.diet.filter(i => !i.done && i.t.trim() && !have.has(norm(i.t).trim())).map(i => i.t.trim()).slice(0, 6), known = [...have, ...goals.map(norm)];
    const chips = [...goals, ...IDEAS.filter(([, re]) => !known.some(t => re.test(t))).map(x => x[0])]; // les objectifs alimentaires d'abord
    const add = `<button type="button" class="btn btn-primary" data-habit-add="">${ic('plus')}Nouvelle habitude</button>`;
    const ul = (t, n, l) => (l.length ? `<section class="mb-5"><h2 class="titre-g">${t}<small>${n}</small></h2><ul class="card groupe overflow-hidden">${l.map(row).join('')}</ul></section>` : '');
    const head = list().length ? `<div class="mb-5 flex flex-wrap items-center gap-x-4 gap-y-3"><p class="min-w-0 flex-1 basis-28 text-[15px]">${!hs.length ? 'Rien de prévu aujourd’hui.' : done === hs.length ? '<b class="text-emerald-700 dark:text-emerald-400">Tout est coché aujourd’hui, bravo !</b>' : `<b>${done} sur ${hs.length}</b> aujourd’hui`}</p>${add}</div>` : '';
    const left = list().length ? ul('Aujourd’hui', hs.length, hs) + ul('Les autres jours', rest.length, rest)
      : `<section class="card mb-5 grid place-items-center px-6 py-10 text-center"><span class="grid h-14 w-14 place-items-center rounded-2xl ${TONES.orange}">${ic('flame', 'h-7 w-7')}</span><h2 class="mt-4 text-xl font-extrabold">Une petite chose par jour</h2><p class="mt-1 max-w-md text-sm muted">Choisis une habitude, coche-la d’un appui chaque jour : la série s’allonge et les douze dernières semaines s’affichent.</p><div class="mt-5">${add}</div></section>`;
    const right = `${sp.length ? `<section class="mb-5"><h2 class="titre-g">Compléments<small>${sp.filter(s => s.log.includes(T)).length} sur ${sp.length}</small></h2><div class="card px-4 py-1.5"><ul>${sp.map(LIFE.suppLine).join('')}</ul></div><p class="mt-2 px-1 text-[13px] muted">Doses et réglages dans <button type="button" class="-my-2 py-2 font-semibold text-indigo-700 underline-offset-2 hover:underline dark:text-indigo-300" data-action="forme" data-value="jour">Repas &amp; forme</button>.</p></section>` : ''}
      ${chips.length ? `<section class="mb-5"><h2 class="titre-g">Pour commencer</h2><div class="flex flex-wrap gap-2">${chips.map(t => `<button type="button" class="fchip min-h-[2.25rem] !whitespace-normal text-left" data-habit-add="${esc(t)}">${ic('plus', 'h-3.5 w-3.5')}${esc(t)}</button>`).join('')}</div></section>` : ''}`;
    return head + duo(left, right.trim());
  }

  /* ---------- Évènements ---------- */
  function add(text = '') {
    const r = text ? read(text) : { t: '', j: ALL }, h = make(r.t, r.j); list().push(h);
    if (!text) editing.add(h.id);
    LIFE.refresh(text ? null : { path: `habits.${h.id}.t`, scroll: true });
    if (text) toast('Habitude ajoutée', h.t, () => { state.life.habits = list().filter(x => x.id !== h.id); LIFE.refresh(); });
  }
  document.addEventListener('change', e => { const id = e.target.dataset && e.target.dataset.habit; if (id) set(id, fmt(today()), e.target.checked); });
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-habit-day],[data-habit-open],[data-habit-edit],[data-habit-add],[data-habit-d],[data-habit-j]'); if (!t) return;
    const ds = t.dataset, flip = (s, k) => { if (!s.delete(k)) s.add(k); };
    if (ds.habitAdd !== undefined) return add(ds.habitAdd);
    if (ds.habitDay) { const h = get(ds.habitDay); if (h) set(h.id, ds.d, !h.log.includes(ds.d)); return; }
    if (ds.habitOpen) flip(opened, ds.habitOpen);
    else if (ds.habitEdit) { const h = get(ds.habitEdit); flip(editing, ds.habitEdit); if (h && !editing.has(h.id) && !h.t.trim() && !h.log.length) state.life.habits = list().filter(x => x !== h); }
    else { const h = get(ds.id); if (!h) return; const j = ds.habitJ || (h.j.includes(ds.habitD) ? h.j.replace(ds.habitD, '') : [...h.j, ds.habitD].sort().join('')); if (j) h.j = j; }
    LIFE.refresh();
  });
  const close = () => { editing.clear(); opened.clear(); };
  return { view, home, stats, set, read, make, due, daysText, close, editing, opened };
})();
