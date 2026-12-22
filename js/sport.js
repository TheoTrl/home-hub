/* Life & Home Hub : Sport. Chargé par life-home-hub.html, dans l'ordre des fichiers js/. */
'use strict';

/* ============================================================
   Sport : séance guidée, programme, charges, progrès, historique
   Données : state.life.sport.plans (séances types) et .hist (séances faites, synchronisées) ;
   la séance en cours reste sur l'appareil (lifehomehub.sport.live.v1) jusqu'à « Terminer ».
   ============================================================ */
const SPORT = (() => {
  const ic = (n, cls = 'h-4 w-4') => `<i data-lucide="${n}" class="${cls}"></i>`;
  const nf1 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
  const dfDay = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
  const dfMonth = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });
  const dfLong = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
  const num = v => { const n = +String(v ?? '').replace(',', '.').trim(); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0; };
  const S = (v, n) => String(v ?? '').slice(0, n);
  const key = t => norm(t).trim();
  const sp = () => state.life.sport;
  const dayIdx = d => (parse(d).getDay() + 6) % 7;
  const monday = d => fmt(addDays(parse(d), -dayIdx(d)));

  /* ---------- Exercices ---------- */
  const GROUPS = { pecs: 'Pectoraux', dos: 'Dos', epaules: 'Épaules', bras: 'Bras', jambes: 'Cuisses', fessiers: 'Fessiers et ischios', mollets: 'Mollets', abdos: 'Abdos et gainage', cardio: 'Cardio', autre: 'Autres' };
  /* Exercices connus par groupe. Type : * poids du corps, ~ durée, + cardio, sinon charge (kg × répétitions) */
  const EXOS = {
    pecs: 'Développé couché, Développé incliné, Développé couché haltères, Développé incliné haltères, Écarté haltères, Écarté poulie, Pec deck, Pompes*, Dips*',
    dos: 'Tractions*, Tirage vertical, Tirage horizontal, Rowing barre, Rowing haltère, Soulevé de terre, Rowing inversé*, Pull-over poulie, Lombaires*',
    epaules: 'Développé militaire, Développé haltères assis, Élévations latérales, Élévations frontales, Oiseau, Face pull, Shrugs',
    bras: 'Curl barre, Curl haltères, Curl marteau, Curl pupitre, Extension poulie, Barre au front, Extension nuque haltère, Dips banc*, Pompes serrées*',
    jambes: 'Squat, Squat goblet, Front squat, Presse à cuisses, Fentes, Fentes bulgares, Leg extension, Hack squat, Squat poids du corps*, Chaise contre un mur~',
    fessiers: 'Soulevé de terre roumain, Leg curl, Hip thrust, Pont fessier*, Good morning, Kettlebell swing, Abducteurs machine',
    mollets: 'Mollets debout, Mollets assis',
    abdos: 'Gainage~, Gainage latéral~, Hollow~, Crunch*, Relevé de jambes*, Roue abdominale*, Mountain climbers*, Russian twist*',
    cardio: 'Course à pied+, Vélo+, Rameur+, Marche rapide+, Natation+, Elliptique+, Fractionné+, Corde à sauter~, Burpees*',
  };
  const KIND = { '*': 'pdc', '~': 'duree', '+': 'cardio' };
  const CATA = Object.entries(EXOS).flatMap(([g, s]) => s.split(', ').map(x => { const k = KIND[x.slice(-1)]; return { t: k ? x.slice(0, -1) : x, g, k: k || 'charge' }; }));
  const CATA_BY = new Map(CATA.map(x => [key(x.t), x]));
  /* Un exercice : connu, sinon deviné d'après son nom */
  function exo(name) {
    const k = key(name), c = CATA_BY.get(k); if (c) return c;
    const [g, kind] = /gainage|planche|chaise|hollow|isometr/.test(k) ? ['abdos', 'duree'] : /course|velo|rameur|marche|natation|elliptique|footing|fractionne|rando|cardio|nage/.test(k) ? ['cardio', 'cardio']
      : /pompe|traction|dips|crunch|burpee|abdo|poids du corps|jumping/.test(k) ? ['autre', 'pdc'] : ['autre', 'charge'];
    return { t: name, g, k: kind };
  }
  const kindOf = (x, forced) => (/^(charge|pdc|duree|cardio)$/.test(forced || '') ? forced : exo(x).k);
  /* Palier pour monter la charge : 2 kg en haltères, 5 kg aux presses, sinon 2,5 kg */
  const stepKg = x => (/halt/.test(key(x)) ? 2 : /presse|hack/.test(key(x)) ? 5 : 2.5);
  const roundTo = (v, s) => Math.max(s, Math.round(v / s) * s);
  /* « 8-12 », « 8 à 12 », « 10 » : [8, 12] */
  function range(r) { const m = String(r || '').match(/\d+/g); if (!m) return [0, 0]; const a = +m[0], b = +(m[1] || m[0]); return [Math.min(a, b), Math.max(a, b)]; }

  /* ---------- Historique, records et conseils ---------- */
  const hist = () => sp().hist;
  const setsOf = (h, x) => h.sets.filter(s => key(s.x) === key(x));
  const pastFor = x => hist().filter(h => setsOf(h, x).length).sort((a, b) => b.d.localeCompare(a.d)); // la plus récente d'abord
  const e1rm = s => (s.kg && s.r ? s.kg * (1 + Math.min(s.r, 15) / 30) : 0); // 1RM estimé (Epley)
  const best = (sets, f) => Math.max(0, ...sets.map(f));
  const score = (k, s) => (k === 'charge' ? e1rm(s) || s.kg || 0 : k === 'pdc' ? s.r || 0 : k === 'duree' ? s.sec || 0 : s.km || s.min || 0);
  const pace = s => (s.km && s.min ? `${Math.floor(s.min / s.km)}:${String(Math.round(((s.min / s.km) % 1) * 60)).padStart(2, '0')} /km` : '');
  const setText = (k, s) => (k === 'charge' ? `${s.kg ? nf1.format(s.kg) + ' kg × ' : ''}${s.r || 0}` : k === 'pdc' ? `${s.r || 0}${s.kg ? ` (+${nf1.format(s.kg)} kg)` : ''}` : k === 'duree' ? `${s.sec || 0} s` : [s.km && `${nf1.format(s.km)} km`, s.min && `${nf1.format(s.min)} min`, pace(s)].filter(Boolean).join(' · '));
  /* « 60 kg × 10, 10, 9 » : la charge une seule fois quand elle ne change pas */
  function setsText(k, sets) {
    if (k === 'charge' && sets.length > 1 && sets.every(s => s.kg === sets[0].kg)) return `${sets[0].kg ? nf1.format(sets[0].kg) + ' kg × ' : ''}${sets.map(s => s.r || 0).join(', ')}`;
    if (k === 'pdc' && sets.every(s => !s.kg)) return `${sets.map(s => s.r || 0).join(', ')} rép.`;
    return sets.map(s => setText(k, s)).join(', ');
  }
  /* Charge de travail d'une séance : celle qui revient le plus, sinon la plus lourde */
  function workKg(sets) { const c = new Map(); sets.forEach(s => s.kg && c.set(s.kg, (c.get(s.kg) || 0) + 1)); return [...c].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0] || 0; }
  /* Conseil pour la prochaine fois (double progression) : toutes les séries au haut de la fourchette → on monte la charge ;
     deux séances sous le bas de la fourchette → on redescend de 10 % ; sinon on garde et on vise une répétition de plus */
  function advise(it) {
    const k = kindOf(it.x, it.k), [lo0, hi0] = range(it.r), past = pastFor(it.x), last = past[0] ? setsOf(past[0], it.x) : null, n = +it.s || (last ? last.length : 3);
    if (k === 'cardio') return last ? { min: last[0].min, km: last[0].km, text: `Dernière fois : ${setText(k, last[0])}.` } : { min: hi0 || '', text: 'Va à ton rythme : note la durée et la distance à la fin.' };
    if (k === 'duree') {
      const goal = hi0 || 30; if (!last) return { sec: goal, text: `Tiens ${goal} s par série.` };
      const top = best(last, s => s.sec || 0), all = last.length >= n && last.every(s => (s.sec || 0) >= goal);
      return all ? { sec: Math.max(goal, top) + 10, up: true, text: `Toutes tenues la dernière fois : passe à ${Math.max(goal, top) + 10} s.` } : { sec: goal, text: `Vise ${goal} s sur chaque série (dernière fois : ${setsText(k, last)}).` };
    }
    const hi = hi0 || 10, lo = lo0 || hi;
    if (k === 'pdc') {
      if (!last) return { r: hi, kg: num(it.kg), text: `Vise ${hi} répétitions par série.` };
      const all = last.length >= n && last.every(s => (s.r || 0) >= hi);
      return all ? { r: hi + 2, kg: workKg(last), up: true, text: `Objectif atteint : vise ${hi + 2} répétitions, ou ajoute un lest.` } : { r: Math.min(hi, best(last, s => s.r || 0) + 1), kg: workKg(last), text: `Une répétition de plus que la dernière fois (${setsText(k, last)}).` };
    }
    if (!last) return { kg: num(it.kg), r: hi, text: num(it.kg) ? `Commence à ${nf1.format(num(it.kg))} kg, ${hi} répétitions propres.` : `Choisis une charge que tu soulèves ${hi} fois proprement, sans forcer.` };
    const w = workKg(last), main = last.filter(s => s.kg >= w);
    if (main.length >= n && main.slice(0, n).every(s => (s.r || 0) >= hi)) { const kg = w + stepKg(it.x); return { kg, r: lo, up: true, text: `${n} × ${hi} réussies la dernière fois : passe à ${nf1.format(kg)} kg.` }; }
    const hard = h => { const ss = setsOf(h, it.x); return ss.filter(s => (s.r || 0) < lo).length > ss.length / 2; };
    if (past.length > 1 && hard(past[0]) && hard(past[1])) { const kg = roundTo(w * 0.9, stepKg(it.x)); return { kg, r: hi, down: true, text: `Deux séances difficiles : redescends à ${nf1.format(kg)} kg pour repartir sur de bonnes bases.` }; }
    return { kg: w, r: Math.min(hi, best(main, s => s.r || 0) + 1), text: `Garde ${nf1.format(w)} kg et gagne une répétition par série (objectif : ${n} × ${hi}).` };
  }
  /* Records battus par ces séries, comparées à tout l'historique (pas de record la première fois) */
  function records(sets, before = hist()) {
    const by = new Map(); sets.forEach(s => { const k = key(s.x); by.set(k, [...(by.get(k) || []), s]); });
    const out = [];
    for (const ss of by.values()) {
      const x = ss[0].x, k = kindOf(x, ss[0].k), prev = before.flatMap(h => setsOf(h, x)); if (!prev.length) continue;
      const f = s => score(k, s), now = Math.max(...ss.map(f));
      if (now > best(prev, f) + 1e-9) out.push({ x, k, text: setText(k, ss.find(s => f(s) === now)) });
    }
    return out;
  }

  /* ---------- Programme : séances types ---------- */
  const planFor = name => { const k = key(name); if (!k) return null; const ps = sp().plans, w = k.match(/[a-z0-9]{2,}/g) || [];
    return ps.find(p => key(p.t) === k) || ps.find(p => { const v = key(p.t).match(/[a-z0-9]{2,}/g) || []; return v.length && w.length && (v.every(x => w.includes(x)) || w.every(x => v.includes(x))); }) || null; };
  const restFor = (k, r) => (k === 'charge' ? (range(r)[1] && range(r)[1] <= 6 ? 150 : 90) : k === 'cardio' ? 0 : 60);
  const newItem = (x, s = '3', r = '8-12', kg = '') => { const k = exo(x).k; return { id: uid(), x: S(x, 80), s: String(s), r: S(k === 'cardio' && r === '8-12' ? '30' : k === 'duree' && r === '8-12' ? '45' : r, 12), kg: S(kg, 6), rest: String(restFor(k, r)) }; };
  /* Durée estimée d'une séance : 40 s par série plus les repos, arrondie à 5 min */
  const planMin = p => Math.max(5, Math.round(p.items.reduce((m, it) => { const k = kindOf(it.x, it.k), n = +it.s || 1; return m + (k === 'cardio' ? num(it.r) || 30 : n * ((k === 'duree' ? range(it.r)[1] || 45 : 40) + (num(it.rest) || 0)) / 60); }, 0) / 5) * 5);
  /* « Squat 4 × 8-10 (60 kg) », « 3x12 fentes », « Gainage 3 × 45 s » → un exercice */
  function parseLine(line) {
    const t = String(line).replace(/^[\s•·*\-–—>]+/, '').replace(/\s+/g, ' ').trim();
    const m = /(\d{1,2}) ?(?:x|×|\*|séries? de) ?(\d{1,3}(?: ?(?:-|à|–|\/) ?\d{1,3})?)/i.exec(t); if (!m) return null;
    let x = t.slice(0, m.index).replace(/[\s:,(–—-]+$/, '').trim();
    if (!x) x = t.slice(m.index + m[0].length).replace(/^\s*(?:s\b|sec\w*|rép\w*|reps?)?[\s:,–—-]*/i, '').split(/[(,;.]/)[0].replace(/^(de |d’|d')/i, '').trim();
    if (!x || x.length > 60 || /^(repos|tours?|séries?|pause)\b/i.test(x)) return null;
    const kg = /(\d+(?:[.,]\d+)?) ?kg/i.exec(t), it = newItem(cap(x), +m[1], m[2].replace(/ ?(?:à|–|\/) ?/, '-').replace(/ /g, ''), kg ? kg[1].replace(',', '.') : '');
    const rest = /repos[^\d]{0,12}(\d{1,3}) ?(s|sec|min)/i.exec(t); if (rest) it.rest = String(+rest[1] * (/min/i.test(rest[2]) ? 60 : 1));
    return it;
  }
  /* Séances de la note « Coach : séances » : chaque paragraphe qui contient au moins deux exercices reconnus */
  function fromCoach() {
    const note = state.life.notes.find(n => /^coach\b.*seance/.test(key(n.title))); if (!note) return [];
    return note.body.split(/\n\s*\n/).map(b => b.split('\n').map(l => l.trim()).filter(Boolean)).map(ls => ({ t: S(ls[0].replace(/^[^\p{L}\d]+/u, '').replace(/[:\s]+$/, ''), 80), items: ls.slice(1).map(parseLine).filter(Boolean) })).filter(b => b.t && b.items.length >= 2);
  }
  const TPL = {
    fullbody: { l: 'Full body', sub: '3 par semaine', days: [0, 2, 4], plans: [['Full body A', 'Squat 3×8-10, Développé couché 3×8-10, Rowing barre 3×8-10, Développé militaire 2×10-12, Curl haltères 2×10-12, Gainage 3×45'], ['Full body B', 'Soulevé de terre roumain 3×8-10, Développé incliné haltères 3×8-12, Tirage vertical 3×8-12, Fentes 3×10-12, Extension poulie 2×10-12, Relevé de jambes 3×10-15']] },
    hautbas: { l: 'Haut / bas', sub: '4 par semaine', days: [0, 1, 3, 4], plans: [['Haut du corps', 'Développé couché 4×6-8, Rowing barre 4×6-8, Développé militaire 3×8-10, Tirage vertical 3×8-10, Curl barre 2×10-12, Barre au front 2×10-12'], ['Bas du corps', 'Squat 4×6-8, Soulevé de terre roumain 3×8-10, Presse à cuisses 3×10-12, Leg curl 3×10-12, Mollets debout 3×12-15, Gainage 3×45']] },
    ppl: { l: 'Push / Pull / Legs', sub: '3 par semaine', days: [0, 2, 4], plans: [['Push', 'Développé couché 4×6-10, Développé haltères assis 3×8-12, Développé incliné haltères 3×8-12, Élévations latérales 3×12-15, Extension poulie 3×10-12'], ['Pull', 'Tractions 4×6-10, Rowing barre 3×8-10, Tirage horizontal 3×10-12, Face pull 3×12-15, Curl haltères 3×10-12'], ['Legs', 'Squat 4×6-8, Soulevé de terre roumain 3×8-10, Fentes bulgares 3×8-12, Leg curl 3×10-12, Mollets debout 4×12-15']] },
    maison: { l: 'À la maison', sub: 'sans matériel', days: [0, 2, 4], plans: [['Maison', 'Pompes 4×8-15, Squat poids du corps 4×15-20, Rowing inversé 3×8-12, Fentes 3×10-12, Dips banc 3×8-15, Pont fessier 3×15-20, Gainage 3×45, Mountain climbers 3×20']] },
  };
  /* Un modèle : ses séances (sans doublon de nom) et, si la semaine est vide, leurs jours */
  function applyTpl(k) {
    const t = TPL[k]; if (!t) return [];
    const made = t.plans.map(([name, list]) => planFor(name) && key(planFor(name).t) === key(name) ? planFor(name) : addPlan(name, list.split(', ').map(parseLine).filter(Boolean)));
    const days = sp().days;
    if (!days.some(d => d.a.trim())) t.days.forEach((i, j) => { const p = made[j % made.length]; days[i] = { a: p.t, min: String(planMin(p)), done: false }; });
    return made;
  }
  function addPlan(t, items = []) { const p = { id: uid(), t: S(t, 80) || 'Nouvelle séance', items }; sp().plans.push(p); return p; }

  /* ---------- Séance en cours (sur cet appareil) ---------- */
  const LIVE = 'lifehomehub.sport.live.v1';
  let live, restTimer = null, lock = null, audio = null;
  const numIn = v => S(String(v ?? '').replace(/[^\d.,]/g, ''), 6);
  function loadLive() {
    try {
      const x = JSON.parse(localStorage.getItem(LIVE) || 'null');
      live = x && Array.isArray(x.list) && ISO.test(x.d || '') ? { ...x, t: S(x.t, 80), plan: S(x.plan, 80), start: +x.start || Date.now(), rest: x.rest && +x.rest.end ? { end: +x.rest.end, sec: +x.rest.sec || 60 } : null,
        list: x.list.filter(e => e && typeof e.x === 'string').slice(0, 30).map(e => ({ x: S(e.x, 80), k: kindOf(e.x, e.k), s: +e.s || 1, r: S(e.r, 12), rest: Math.min(600, +e.rest || 0), tip: S(e.tip, 200), tone: e.tone === 'up' || e.tone === 'down' ? e.tone : '',
          sets: (Array.isArray(e.sets) ? e.sets : []).slice(0, 12).map(s => ({ kg: numIn(s.kg), r: numIn(s.r), sec: numIn(s.sec), min: numIn(s.min), km: numIn(s.km), ok: !!s.ok })) })) } : null;
    } catch (e) { live = null; }
  }
  function saveLive() { try { if (live) localStorage.setItem(LIVE, JSON.stringify(live)); else localStorage.removeItem(LIVE); } catch (e) { /* stockage plein : la séance reste en mémoire */ } }
  const current = () => { if (live === undefined) loadLive(); return live; };
  function entry(it) {
    const k = kindOf(it.x, it.k), a = advise({ ...it, k }), n = Math.max(1, Math.min(10, +it.s || (k === 'cardio' ? 1 : 3)));
    return { x: S(it.x, 80), k, s: n, r: S(it.r, 12), rest: Math.min(600, it.rest === undefined || it.rest === '' ? restFor(k, it.r) : +it.rest || 0), tip: a.text, tone: a.up ? 'up' : a.down ? 'down' : '',
      sets: Array.from({ length: n }, () => ({ kg: a.kg ? String(a.kg) : numIn(it.kg), r: a.r ? String(a.r) : '', sec: a.sec ? String(a.sec) : '', min: a.min ? String(a.min) : '', km: a.km ? String(a.km) : '', ok: false })) };
  }
  function start(planId) {
    const p = sp().plans.find(x => x.id === planId) || null, T = fmt(today()), name = sp().days[dayIdx(T)].a.trim();
    live = { id: uid(), d: T, t: p ? p.t : name || 'Séance libre', plan: p ? p.id : '', start: Date.now(), rest: null, list: (p ? p.items : []).filter(it => it.x.trim()).map(entry) };
    saveLive(); return live;
  }
  function addExo(x) { if (!current() || !String(x).trim()) return; live.list.push(entry(newItem(S(String(x).trim(), 80)))); saveLive(); }
  /* Une valeur d'une série ; les séries suivantes non cochées, vides ou identiques, suivent (on note la charge une seule fois) */
  function setVal(i, j, f, v) {
    const e = current() && live.list[i], s = e && e.sets[j]; if (!s || !['kg', 'r', 'sec', 'min', 'km'].includes(f)) return [];
    const old = s[f]; s[f] = numIn(v);
    const moved = []; e.sets.forEach((x, k) => { if (k > j && !x.ok && (x[f] === '' || x[f] === old)) { x[f] = s[f]; moved.push(k); } });
    saveLive(); return moved;
  }
  /* Coche une série ; le repos de l'exercice démarre, sauf après la toute dernière série */
  function tick(i, j) {
    const e = current() && live.list[i], s = e && e.sets[j]; if (!s) return;
    s.ok = !s.ok;
    const left = live.list.some(x => x.sets.some(y => !y.ok));
    live.rest = s.ok && e.rest && left ? { end: Date.now() + e.rest * 1000, sec: e.rest } : s.ok ? null : live.rest;
    saveLive();
  }
  /* Les séries cochées, prêtes à garder (nombres seulement) */
  const keepSet = (e, s) => { const o = { x: e.x }; if (e.k === 'charge' || e.k === 'pdc') { if (num(s.kg)) o.kg = num(s.kg); o.r = Math.round(num(s.r)); } if (e.k === 'duree') o.sec = Math.round(num(s.sec)); if (e.k === 'cardio') { if (num(s.min)) o.min = num(s.min); if (num(s.km)) o.km = num(s.km); } if (e.k !== exo(e.x).k) o.k = e.k; return o; };
  /* Termine : la séance rejoint l'historique (records notés) et le jour prévu de la semaine est coché */
  function commit() {
    if (!current()) return null;
    const sets = live.list.flatMap(e => e.sets.filter(s => s.ok).map(s => keepSet(e, s)));
    if (!sets.length) return null;
    const pr = records(sets), h = { id: live.id, d: live.d, t: live.t, plan: live.plan, min: Math.min(600, Math.max(1, Math.round((Date.now() - live.start) / 60000))), sets, pr: pr.map(x => x.x) };
    hist().push(h); hist().sort((a, b) => a.d.localeCompare(b.d));
    if (hist().length > 500) hist().splice(0, hist().length - 500);
    const day = sp().days[dayIdx(live.d)];
    if (monday(live.d) === monday(fmt(today())) && day && day.a.trim() && !day.done) day.done = true;
    stop(); save();
    return { h, pr };
  }
  function stop() { live = null; saveLive(); clearInterval(restTimer); restTimer = null; awake(false); }

  /* Chrono du repos : barre en bas de l'écran, sonnerie et vibration à la fin */
  const clock = n => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
  const restLeft = () => (live && live.rest ? Math.max(0, Math.ceil((live.rest.end - Date.now()) / 1000)) : 0);
  function restTick() {
    if (!live || !live.rest) { clearInterval(restTimer); restTimer = null; return; }
    const n = restLeft();
    document.querySelectorAll('[data-sport-rest]').forEach(el => { el.textContent = clock(n); });
    document.querySelectorAll('[data-sport-restbar]').forEach(el => { el.style.width = `${100 - (n / live.rest.sec) * 100}%`; });
    if (n > 0) return;
    if (Date.now() - live.rest.end < 60000) ring();
    live.rest = null; saveLive(); clearInterval(restTimer); restTimer = null;
    const bar = fEl('sport-restbox'); if (bar) bar.remove();
    toast('Repos terminé', 'C’est reparti pour la série suivante !', null, 'info');
  }
  function ring() {
    try { if (navigator.vibrate) navigator.vibrate([250, 120, 250, 120, 400]); } catch (e) {}
    try { [880, 880, 1175].forEach((hz, k) => { const o = audio.createOscillator(), g = audio.createGain(), at = audio.currentTime + k * 0.25; o.frequency.value = hz; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.5, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.2); o.connect(g); g.connect(audio.destination); o.start(at); o.stop(at + 0.22); }); } catch (e) {}
  }
  /* Écran allumé pendant la séance */
  async function awake(on) {
    try {
      if (!on) { const l = lock; lock = null; if (l) await l.release(); return; }
      if (!lock || lock.released) lock = await navigator.wakeLock.request('screen');
    } catch (e) {}
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && ui.view === 'sport' && current()) { awake(true); restTick(); } });

  /* ---------- Gabarits ---------- */
  const TABS = { seance: 'Séance', programme: 'Programme', progres: 'Progrès', historique: 'Historique' };
  const tab = () => (TABS[ui.sport] ? ui.sport : 'seance');
  const editing = new Set();
  const tile = (icon, tone) => `<span class="grid h-11 w-11 shrink-0 place-items-center rounded-xl ${TONES[tone]}">${ic(icon, 'h-5 w-5')}</span>`;
  const btn = (act, label, icon, cls = 'btn-soft', more = '') => `<button type="button" class="btn ${cls}" data-sport="${act}" ${more}>${icon ? ic(icon) : ''}${label}</button>`;
  const target = it => { const k = kindOf(it.x, it.k), n = +it.s || 1; return k === 'cardio' ? (num(it.r) ? `${num(it.r)} min` : 'Cardio') : k === 'duree' ? `${n} × ${range(it.r)[1] || 45} s` : `${n} × ${S(it.r, 12) || '10'}${k === 'pdc' ? ' rép.' : ''}`; };
  const toneTip = t => (t === 'up' ? 'text-emerald-700 dark:text-emerald-300' : t === 'down' ? 'text-amber-700 dark:text-amber-300' : 'muted');
  const exoList = () => [...new Set([...CATA.map(x => x.t), ...hist().flatMap(h => h.sets.map(s => s.x)), ...sp().plans.flatMap(p => p.items.map(i => i.x))].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr'));
  const datalist = () => `<datalist id="sport-exos">${exoList().map(x => `<option value="${esc(x)}"></option>`).join('')}</datalist>`;

  /* Onglet Séance : la séance en cours, sinon celle du jour */
  function liveHTML() {
    const all = live.list.flatMap(e => e.sets), ok = all.filter(s => s.ok).length, since = new Date(live.start);
    const field = (i, j, f, v, label, unit, wide = 'w-[4.5rem]') => `<label class="relative ${wide}"><input class="input px-2 py-2 pr-7 text-center tabular-nums" inputmode="decimal" enterkeyhint="done" data-sport-in="${i}.${j}.${f}" value="${esc(v)}" aria-label="${label}" /><span class="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[11px] muted">${unit}</span></label>`;
    const cells = (e, i, s, j) => e.k === 'charge' ? field(i, j, 'kg', s.kg, 'Charge en kg', 'kg') + field(i, j, 'r', s.r, 'Répétitions', '×') : e.k === 'pdc' ? field(i, j, 'r', s.r, 'Répétitions', 'rép.', 'w-[5.5rem]') + field(i, j, 'kg', s.kg, 'Lest en kg (facultatif)', 'kg') : e.k === 'duree' ? field(i, j, 'sec', s.sec, 'Durée en secondes', 's', 'w-[5.5rem]') : field(i, j, 'min', s.min, 'Durée en minutes', 'min', 'w-[5.5rem]') + field(i, j, 'km', s.km, 'Distance en km', 'km');
    const card = (e, i) => {
      const past = pastFor(e.x)[0], last = past ? setsOf(past, e.x) : null, done = e.sets.every(s => s.ok);
      return `<section class="card mb-3 p-4 ${done ? 'opacity-70' : ''}" id="sport-e${i}">
        <div class="flex items-start gap-3"><div class="min-w-0 flex-1"><h3 class="text-[15px] font-bold leading-snug">${done ? ic('circle-check', 'mr-1 inline h-4 w-4 align-[-2px] text-emerald-500') : ''}${esc(e.x)}</h3>
          <p class="text-xs muted">${esc(GROUPS[exo(e.x).g])} · ${esc(target(e))}${e.rest ? ` · repos ${clock(e.rest)}` : ''}</p></div>
          <button type="button" class="icon-btn h-9 w-9 text-slate-400 hover:text-red-500" data-sport="del-exo" data-i="${i}" title="Retirer l’exercice" aria-label="Retirer ${esc(e.x)}">${ic('x')}</button></div>
        ${e.tip ? `<p class="mt-2 flex items-start gap-1.5 text-[13px] ${toneTip(e.tone)}">${ic(e.tone === 'up' ? 'trending-up' : e.tone === 'down' ? 'trending-down' : 'target', 'mt-0.5 h-3.5 w-3.5 shrink-0')}${esc(e.tip)}</p>` : ''}
        ${last ? `<p class="mt-1 text-xs muted">Dernière fois (${esc(dfDay.format(parse(past.d)))}) : ${esc(setsText(e.k, last))}</p>` : ''}
        <ol class="mt-3 space-y-2">${e.sets.map((s, j) => `<li class="flex items-center gap-2"><span class="w-6 shrink-0 text-center text-xs font-bold tabular-nums muted">${j + 1}</span>${cells(e, i, s, j)}
          <button type="button" class="ml-auto grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 transition ${s.ok ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 text-slate-400 hover:border-emerald-500 dark:border-white/20'}" data-sport="ok" data-i="${i}" data-j="${j}" aria-pressed="${s.ok}" aria-label="Série ${j + 1} faite">${ic('check', 'h-5 w-5')}</button></li>`).join('')}</ol>
        <div class="mt-2 flex gap-2">${btn('add-set', 'Série', 'plus', 'btn-ghost px-2 text-xs', `data-i="${i}"`)}${e.sets.length > 1 ? btn('del-set', 'Retirer une série', 'minus', 'btn-ghost px-2 text-xs', `data-i="${i}"`) : ''}</div>
      </section>`;
    };
    const n = restLeft();
    return `<section class="card mb-4 p-4 sm:p-5"><div class="flex items-center gap-3">${tile('dumbbell', 'emerald')}<div class="min-w-0 flex-1"><p class="text-[13px] muted">Séance en cours · commencée à ${since.getHours()} h ${String(since.getMinutes()).padStart(2, '0')}</p><h2 class="truncate text-xl font-extrabold">${esc(live.t)}</h2></div></div>
        <div class="mt-3 flex items-center gap-2 text-xs muted"><div class="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-900/5 dark:bg-white/[0.06]"><div class="h-full rounded-full bg-emerald-500" style="width:${all.length ? Math.round((ok / all.length) * 100) : 0}%"></div></div><span class="shrink-0 tabular-nums">${ok}/${all.length} séries</span></div></section>
      ${live.list.map(card).join('') || '<p class="mb-4 text-sm muted">Ajoute ton premier exercice : il sera gardé dans l’historique avec ses séries.</p>'}
      <div class="card mb-4 flex gap-2 p-3"><input id="sport-add" class="input min-w-0 flex-1" list="sport-exos" placeholder="Ajouter un exercice…" enterkeyhint="done" aria-label="Exercice à ajouter" />${btn('add-exo', 'Ajouter', 'plus', 'btn-soft shrink-0')}</div>${datalist()}
      <div class="flex flex-col gap-2 sm:flex-row">${btn('finish', 'Terminer la séance', 'flag', 'btn-primary min-h-[48px] flex-1')}${btn('cancel', 'Abandonner', 'trash-2', 'btn-ghost min-h-[48px]')}</div>
      ${n ? `<div id="sport-restbox" class="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 mx-auto max-w-md px-3 lg:bottom-6"><div class="card overflow-hidden !bg-pop p-3 shadow-xl"><div class="flex items-center gap-3">${ic('timer', 'h-5 w-5 text-indigo-600 dark:text-indigo-300')}<div class="flex-1"><p class="text-xs muted">Repos</p><p class="text-2xl font-extrabold tabular-nums" data-sport-rest>${clock(n)}</p></div>
        ${btn('rest-less', '−15 s', '', 'btn-ghost px-2 text-xs')}${btn('rest-more', '+15 s', '', 'btn-ghost px-2 text-xs')}${btn('rest-skip', 'Passer', 'skip-forward', 'btn-soft px-3 text-xs')}</div>
        <div class="mt-2 h-1 overflow-hidden rounded-full bg-slate-900/5 dark:bg-white/[0.06]"><div class="h-full rounded-full bg-indigo-500" data-sport-restbar style="width:${100 - (n / live.rest.sec) * 100}%"></div></div></div></div><div class="h-24"></div>` : ''}`;
  }
  const planLines = p => `<ul class="mt-3 space-y-1.5">${p.items.filter(it => it.x.trim()).map(it => { const a = advise(it); return `<li class="flex items-baseline gap-2 text-sm"><span class="min-w-0 flex-1 truncate font-medium">${esc(it.x)}</span><span class="shrink-0 tabular-nums muted">${esc(target(it))}${kindOf(it.x, it.k) === 'charge' && a.kg ? ` · ${nf1.format(a.kg)} kg` : ''}</span>${a.up ? ic('trending-up', 'h-3.5 w-3.5 shrink-0 self-center text-emerald-500') : a.down ? ic('trending-down', 'h-3.5 w-3.5 shrink-0 self-center text-amber-500') : ''}</li>`; }).join('')}</ul>`;
  function weekDots() {
    const T = fmt(today()), ti = dayIdx(T), st = sp().days, n = st.filter(d => d.a.trim()).length, done = st.filter(d => d.a.trim() && d.done).length;
    return `<div class="mt-4 grid grid-cols-7 gap-1">${st.map((d, i) => `<div class="text-center" title="${esc(d.a.trim() || 'Repos')}"><span class="text-xs font-semibold ${i === ti ? 'text-indigo-700 dark:text-indigo-300' : 'muted'}">${DAYS[i].slice(0, 3)}.</span><span class="mx-auto mt-1 grid aspect-square w-full max-w-[2.25rem] place-items-center rounded-full ${d.done && d.a.trim() ? 'bg-emerald-500 text-white' : d.a.trim() ? 'border-2 border-emerald-500/50' : 'bg-slate-900/[0.04] dark:bg-white/[0.05]'}">${d.done && d.a.trim() ? ic('check', 'h-4 w-4') : ''}</span></div>`).join('')}</div>
      <p class="mt-3 text-sm font-semibold">${n ? `${done} séance${pl(done)} sur ${n} cette semaine` : 'Aucune séance prévue cette semaine'}</p>`;
  }
  function seanceHTML() {
    if (current()) return liveHTML();
    const T = fmt(today()), d = sp().days[dayIdx(T)], name = d.a.trim(), p = planFor(name), plans = sp().plans, todayDone = hist().filter(h => h.d === T);
    const coach = name && !p && LIFE.sessionOf(name, T) ? LIFE.sessionHTML(T) : '';
    const others = plans.filter(x => x !== p);
    const startOther = others.length ? `<div class="mt-4"><p class="mb-2 text-xs font-semibold muted">${p || name ? 'Ou une autre séance' : 'Faire quand même une séance'}</p><div class="flex flex-wrap gap-2">${others.map(x => `<button type="button" class="fchip" data-sport="start" data-p="${x.id}">${ic('play', 'h-3.5 w-3.5')}${esc(x.t)}</button>`).join('')}<button type="button" class="fchip" data-sport="start" data-p="">${ic('plus', 'h-3.5 w-3.5')}Séance libre</button></div></div>` : '';
    const done = todayDone.length ? `<section class="card mb-4 p-4 sm:p-5">${panelHead('party-popper', 'emerald', 'Bravo, séance faite !', todayDone.map(h => `${h.t} · ${h.min} min`).join(' · '))}${todayDone.map(h => h.pr.length ? `<p class="text-sm">${ic('trophy', 'mr-1 inline h-4 w-4 align-[-3px] text-amber-500')}Record${pl(h.pr.length)} : ${esc(h.pr.join(', '))}</p>` : '').join('')}${linkBtn('data-sport="tab" data-v="historique"', 'Voir le détail')}</section>` : '';
    const empty = !plans.length ? `<section class="card mb-4 p-4 sm:p-5">${panelHead('clipboard-list', 'sky', 'Crée ton programme', 'Une séance type par entraînement : le hub suit tes charges et te dit quand monter')}
        <div class="flex flex-wrap gap-2">${Object.entries(TPL).map(([k, t]) => `<button type="button" class="fchip" data-sport="tpl" data-v="${k}">${ic('wand-sparkles', 'h-3.5 w-3.5')}${t.l} <span class="muted">· ${t.sub}</span></button>`).join('')}${fromCoach().length ? `<button type="button" class="fchip" data-sport="coach">${ic('clipboard-list', 'h-3.5 w-3.5')}Depuis ma fiche du coach</button>` : ''}<button type="button" class="fchip" data-sport="new-plan">${ic('plus', 'h-3.5 w-3.5')}Séance vide</button></div></section>` : '';
    return `${done}<section class="card mb-4 p-4 sm:p-5">
        <div class="flex items-center gap-3">${tile(name ? 'dumbbell' : 'sofa', name ? 'emerald' : 'indigo')}<div class="min-w-0 flex-1"><p class="text-[13px] muted">${esc(cap(dfLong.format(today())))}</p><h2 class="text-xl font-extrabold [overflow-wrap:anywhere]">${name ? esc(name) : 'Repos'}</h2></div>${p ? `<span class="text-xs tabular-nums muted">≈ ${planMin(p)} min</span>` : ''}</div>
        ${p ? planLines(p) : coach ? `<div class="mt-3">${coach}</div>` : ''}
        ${p ? btn('start', d.done ? 'Refaire la séance' : 'Commencer la séance', 'play', 'btn-primary mt-4 min-h-[48px] w-full', `data-p="${p.id}"`)
          : name ? `<div class="mt-4 flex flex-col gap-2 sm:flex-row">${btn('plan-from-day', `Créer la séance « ${esc(S(name, 40))} »`, 'list-plus', 'btn-primary min-h-[48px] flex-1')}${btn('start', 'Séance libre', 'play', 'btn-soft min-h-[48px]', 'data-p=""')}</div><p class="mt-2 text-xs muted">Une séance type garde tes exercices : le hub propose ensuite la charge de chaque série.</p>` : ''}
        ${startOther || (!p && !name ? `<div class="mt-4">${btn('start', 'Séance libre', 'play', 'btn-soft min-h-[44px] w-full', 'data-p=""')}</div>` : '')}
        ${weekDots()}</section>${empty}`;
  }

  /* À côté de la séance du jour : les dernières faites */
  function recentHTML() {
    const l = hist().slice(-4).reverse(); if (!l.length) return '';
    return lineGroup('Dernières séances', l.length, l.map(h => `<li class="ligne pr-3" data-sport="tab" data-v="historique" data-action="rien" tabindex="0"><span class="grid h-8 w-8 shrink-0 place-items-center rounded-lg ${TONES.emerald}">${ic('dumbbell')}</span><div class="min-w-0 flex-1"><p class="truncate text-[15px] font-semibold">${esc(h.t)}</p><p class="truncate text-[13px] muted">${esc(dfDay.format(parse(h.d)))} · ${h.min} min · ${h.sets.length} série${pl(h.sets.length)}</p></div>${h.pr.length ? `<span class="pill bg-amber-500/15 text-amber-800 dark:text-amber-300">${ic('trophy', 'h-3 w-3')}${h.pr.length}</span>` : ''}</li>`));
  }

  /* Onglet Programme : la semaine (venue de « Sport & repas ») et les séances types */
  function planCard(p) {
    const ed = editing.has(p.id), days = sp().days;
    if (!ed) return `<section class="card mb-3 p-4 sm:p-5"><div class="flex items-start gap-3"><div class="min-w-0 flex-1"><h3 class="font-bold [overflow-wrap:anywhere]">${esc(p.t)}</h3><p class="text-xs muted">${p.items.length} exercice${pl(p.items.length)} · ≈ ${planMin(p)} min</p></div>
        ${btn('edit', 'Modifier', 'pencil', 'btn-ghost px-2.5 py-1.5 text-xs', `data-p="${p.id}"`)}</div>
        ${planLines(p)}
        <div class="mt-3 flex flex-wrap items-center gap-1"><span class="mr-1 text-xs font-semibold muted">Jours</span>${days.map((d, i) => { const on = key(d.a) === key(p.t); return `<button type="button" class="h-8 min-w-[2.2rem] rounded-lg px-1 text-xs font-bold transition ${on ? 'bg-emerald-500 text-white' : 'bg-slate-900/[0.05] muted hover:bg-slate-900/10 dark:bg-white/[0.06]'}" data-sport="day" data-p="${p.id}" data-i="${i}" aria-pressed="${on}" title="${on ? 'Retirer du' : 'Mettre au'} ${DAYS[i].toLowerCase()}">${DAYS[i].slice(0, 3)}</button>`; }).join('')}</div>
        ${btn('start', 'Commencer', 'play', 'btn-soft mt-3 w-full', `data-p="${p.id}"`)}</section>`;
    const inp = (path, v, label, cls, more = '') => `<input class="input ${cls}" data-sport-in="${path}" value="${esc(v)}" aria-label="${label}" ${more} />`;
    const row = it => `<li class="rounded-xl border border-slate-200/70 p-2.5 dark:border-white/[0.07]"><div class="flex gap-2">${inp(`plan.${p.id}.${it.id}.x`, it.x, 'Exercice', 'min-w-0 flex-1 py-2', 'list="sport-exos" placeholder="Exercice"')}<button type="button" class="icon-btn h-10 w-10 shrink-0 text-slate-400 hover:text-red-500" data-sport="del-item" data-p="${p.id}" data-it="${it.id}" aria-label="Retirer ${esc(it.x)}">${ic('trash-2')}</button></div>
        <div class="mt-2 grid grid-cols-4 gap-2">${[['s', 'Séries', 'numeric'], ['r', kindOf(it.x, it.k) === 'duree' ? 'Secondes' : kindOf(it.x, it.k) === 'cardio' ? 'Minutes' : 'Rép.', 'text'], ['kg', 'Kg départ', 'decimal'], ['rest', 'Repos (s)', 'numeric']].map(([f, l, m]) => `<label class="min-w-0"><span class="label">${l}</span>${inp(`plan.${p.id}.${it.id}.${f}`, it[f], l, 'px-2 py-1.5 text-center tabular-nums', `inputmode="${m}"`)}</label>`).join('')}</div></li>`;
    return `<section class="card mb-3 p-4 ring-2 ring-indigo-500/30 sm:p-5"><label class="block"><span class="label">Nom de la séance</span>${inp(`plan.${p.id}.t`, p.t, 'Nom de la séance', '', 'placeholder="Haut du corps"')}</label>
        <ul class="mt-3 space-y-2">${p.items.map(row).join('')}</ul>${datalist()}
        <div class="mt-3 flex flex-wrap gap-2">${btn('add-item', 'Exercice', 'plus', 'btn-soft', `data-p="${p.id}"`)}</div>
        <div class="mt-4 flex items-center justify-between gap-2">${btn('del-plan', 'Supprimer', 'trash-2', 'btn-ghost px-2.5 !text-red-600 dark:!text-red-400', `data-p="${p.id}"`)}${btn('edit', 'Terminé', 'check', 'btn-primary', `data-p="${p.id}"`)}</div></section>`;
  }
  function programmeHTML() {
    const plans = sp().plans, coach = fromCoach().filter(b => !planFor(b.t) || key(planFor(b.t).t) !== key(b.t));
    return `<h2 class="titre-g">Mes séances<small>${plans.length}</small></h2>
      ${plans.length ? `<div class="grid items-start gap-x-4 lg:grid-cols-2">${plans.map(planCard).join('')}</div>` : '<p class="mb-3 text-sm muted">Une séance type = une liste d’exercices avec leurs séries. Choisis un modèle ou pars de zéro.</p>'}
      <div class="mb-6 flex flex-wrap gap-2">${btn('new-plan', 'Nouvelle séance', 'plus', 'btn-soft')}${coach.length ? btn('coach', `Depuis ma fiche du coach (${coach.length})`, 'clipboard-list', 'btn-soft') : ''}</div>
      <details class="mb-6" ${plans.length ? '' : 'open'}><summary class="flex min-h-[40px] cursor-pointer select-none items-center gap-2 text-xs font-semibold muted">${ic('wand-sparkles', 'h-3.5 w-3.5')}Modèles de programme${ic('chevron-down', 'chev h-3.5 w-3.5 transition')}</summary>
        <div class="mt-2 grid gap-2 sm:grid-cols-2">${Object.entries(TPL).map(([k, t]) => `<button type="button" class="card flex items-start gap-3 p-3 text-left" data-sport="tpl" data-v="${k}">${tile('wand-sparkles', 'violet')}<span class="min-w-0"><b class="block text-sm">${t.l} · ${t.sub}</b><span class="block text-xs muted">${esc(t.plans.map(x => x[0]).join(', '))}</span></span></button>`).join('')}</div></details>
      <h2 class="titre-g">Ma semaine</h2>${LIFE.weekPlan()}`;
  }

  /* Onglet Progrès : un exercice à la fois (courbe, records, conseil), puis la régularité et le volume par groupe */
  function progresHTML() {
    const count = new Map(); hist().forEach(h => new Set(h.sets.map(s => s.x)).forEach(x => { const k = key(x), c = count.get(k); count.set(k, { x: c ? c.x : x, n: (c ? c.n : 0) + 1, d: h.d }); }));
    const names = [...count.values()].sort((a, b) => b.d.localeCompare(a.d) || b.n - a.n);
    if (!names.length) return smallEmpty('chart-line', 'Pas encore de séance enregistrée', 'Termine une séance guidée : tes charges, tes records et ta progression apparaîtront ici.');
    const cur = names.find(x => key(x.x) === key(ui.sportEx || '')) || names[0], x = cur.x, k = kindOf(x), past = pastFor(x), all = past.flatMap(h => setsOf(h, x));
    const f = s => score(k, s), top = all.find(s => f(s) === best(all, f)), plan = sp().plans.flatMap(p => p.items).find(it => key(it.x) === key(x)), a = advise(plan || { x, s: setsOf(past[0], x).length, r: '' });
    const pts = [...past].reverse().map(h => { const ss = setsOf(h, x); return { x: dfDay.format(parse(h.d)), y: Math.round(best(ss, f) * 10) / 10, tip: `${dfDay.format(parse(h.d))} : ${setsText(k, ss)}` }; });
    const unit = k === 'charge' ? 'kg' : k === 'pdc' ? 'rép.' : k === 'duree' ? 's' : '';
    const stat = (l, v, sub = '') => `<div class="rounded-xl bg-slate-900/[0.03] p-3 dark:bg-white/[0.04]"><p class="text-[11px] font-semibold uppercase tracking-wide muted">${l}</p><p class="mt-0.5 text-lg font-extrabold tabular-nums">${v}</p>${sub ? `<p class="text-[11px] muted">${sub}</p>` : ''}</div>`;
    // Régularité : séances par semaine (12 semaines) ; séries par groupe sur 7 jours
    const mon0 = monday(fmt(today())), weeks = Array.from({ length: 12 }, (_, i) => fmt(addDays(parse(mon0), (i - 11) * 7)));
    const perWeek = weeks.map(w => ({ x: dfDay.format(parse(w)), y: hist().filter(h => monday(h.d) === w).length, tip: `Semaine du ${dfDay.format(parse(w))} : ${hist().filter(h => monday(h.d) === w).length} séance(s)` }));
    const from = fmt(addDays(today(), -6)), groups = {}; hist().filter(h => h.d >= from).forEach(h => h.sets.forEach(s => { const g = exo(s.x).g; if (g !== 'cardio') groups[g] = (groups[g] || 0) + 1; }));
    const gmax = Math.max(20, ...Object.values(groups));
    return `<div class="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">${names.map(n => `<button type="button" class="fchip shrink-0 ${n === cur ? '!bg-indigo-600 !text-on' : ''}" data-sport="exo" data-v="${esc(n.x)}" aria-pressed="${n === cur}">${esc(n.x)}</button>`).join('')}</div>
      <div class="grid items-start gap-5 xl:grid-cols-2"><section class="card min-w-0 p-4 sm:p-5">${panelHead(k === 'cardio' ? 'footprints' : 'dumbbell', 'emerald', esc(x), `${esc(GROUPS[exo(x).g])} · ${past.length} séance${pl(past.length)}`)}
        <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">${stat('Record', top ? esc(setText(k, top)) : '—', top ? esc(dfDay.format(parse(past.find(h => setsOf(h, x).includes(top)).d))) : '')}${k === 'charge' ? stat('1RM estimé', `${nf1.format(Math.round(best(all, e1rm)))} kg`, 'charge max pour 1 répétition') : ''}${stat('Dernière fois', esc(setsText(k, setsOf(past[0], x))), esc(dfDay.format(parse(past[0].d))))}</div>
        ${pts.length > 1 ? `<p class="mb-2 mt-4 text-xs font-semibold muted">${k === 'charge' ? '1RM estimé par séance (kg)' : `Meilleure série par séance (${unit || 'km'})`}</p>${svgChart(pts, { color: '#10b981', area: true, label: 'Progression de ' + x })}` : ''}
        <p class="mt-4 flex items-start gap-2 rounded-xl bg-emerald-500/10 px-3 py-2 text-sm">${ic(a.up ? 'trending-up' : a.down ? 'trending-down' : 'target', 'mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400')}<span><b>Prochaine fois :</b> ${esc(a.text)}</span></p>
        <ul class="mt-4 space-y-1">${past.slice(0, 8).map(h => `<li class="flex gap-3 text-sm"><span class="w-14 shrink-0 tabular-nums muted">${esc(dfDay.format(parse(h.d)))}</span><span class="min-w-0 flex-1">${esc(setsText(k, setsOf(h, x)))}</span>${h.pr.some(p => key(p) === key(x)) ? ic('trophy', 'h-4 w-4 shrink-0 text-amber-500') : ''}</li>`).join('')}</ul></section>
      <div class="min-w-0 space-y-5"><section class="card p-4 sm:p-5">${panelHead('calendar-check', 'sky', 'Régularité', 'Séances par semaine, sur 12 semaines')}${svgChart(perWeek, { type: 'bar', zero: true, color: '#0ea5e9', label: 'Séances par semaine', h: 'h-32' })}</section>
        <section class="card p-4 sm:p-5">${panelHead('layers', 'violet', 'Séries par muscle', '7 derniers jours · repère : 10 à 20 séries par semaine')}
          ${Object.keys(groups).length ? `<ul class="space-y-2">${Object.entries(groups).sort((p, q) => q[1] - p[1]).map(([g, n]) => `<li class="grid grid-cols-[7.5rem_1fr_2rem] items-center gap-2 text-sm"><span class="truncate">${esc(GROUPS[g])}</span><span class="relative h-2 overflow-hidden rounded-full bg-slate-900/5 dark:bg-white/[0.06]"><span class="absolute inset-y-0 left-0 rounded-full ${n >= 10 ? 'bg-emerald-500' : 'bg-indigo-500'}" style="width:${Math.round((n / gmax) * 100)}%"></span><span class="absolute inset-y-0 w-px bg-slate-500/60" style="left:${Math.round((10 / gmax) * 100)}%"></span></span><span class="text-right tabular-nums muted">${n}</span></li>`).join('')}</ul>` : '<p class="text-sm muted">Aucune série de musculation ces 7 derniers jours.</p>'}</section></div></div>`;
  }

  /* Onglet Historique : par mois, chaque séance se déplie */
  function historiqueHTML() {
    const list = [...hist()].sort((a, b) => b.d.localeCompare(a.d));
    if (!list.length) return smallEmpty('history', 'Aucune séance pour l’instant', 'Les séances terminées depuis l’onglet « Séance » s’ajoutent ici, avec leurs séries et tes records.');
    const months = new Map(); list.forEach(h => { const m = h.d.slice(0, 7); months.set(m, [...(months.get(m) || []), h]); });
    const vol = h => sum(h.sets.map(s => (s.kg || 0) * (s.r || 0)));
    const one = h => { const by = new Map(); h.sets.forEach(s => { const k = key(s.x); by.set(k, [...(by.get(k) || []), s]); }); const v = vol(h);
      return `<li><details class="group" ${editing.has('h-' + h.id) ? 'open' : ''}><summary class="ligne cursor-pointer select-none pr-3"><span class="grid h-11 w-11 shrink-0 place-content-center rounded-xl bg-emerald-500/10 text-center text-emerald-700 dark:text-emerald-300"><b class="block text-base font-extrabold leading-none">${+h.d.slice(8)}</b><span class="text-[10px] font-semibold">${esc(DAYS[dayIdx(h.d)].slice(0, 3))}.</span></span>
        <div class="min-w-0 flex-1"><p class="truncate font-semibold">${esc(h.t)}</p><p class="text-[13px] muted">${h.min} min · ${h.sets.length} série${pl(h.sets.length)}${v ? ` · ${nf1.format(v >= 1000 ? v / 1000 : v)} ${v >= 1000 ? 't' : 'kg'} soulevés` : ''}</p></div>${h.pr.length ? `<span class="pill bg-amber-500/15 text-amber-700 dark:text-amber-300">${ic('trophy', 'h-3 w-3')}${h.pr.length}</span>` : ''}${ic('chevron-down', 'chev h-4 w-4 shrink-0 transition muted')}</summary>
        <div class="px-4 pb-3 sm:pl-[4.5rem]"><ul class="space-y-1 text-sm">${[...by.values()].map(ss => `<li><b class="font-semibold">${esc(ss[0].x)}</b> <span class="muted">· ${esc(setsText(kindOf(ss[0].x, ss[0].k), ss))}</span>${h.pr.some(p => key(p) === key(ss[0].x)) ? ` ${ic('trophy', 'inline h-3.5 w-3.5 align-[-2px] text-amber-500')}` : ''}</li>`).join('')}</ul>
          ${btn('del-hist', 'Supprimer cette séance', 'trash-2', 'btn-ghost -ml-2 mt-2 px-2 text-xs !text-red-600 dark:!text-red-400', `data-h="${h.id}"`)}</div></details></li>`; };
    return [...months].map(([m, hs]) => lineGroup(esc(cap(dfMonth.format(parse(m + '-01')))), hs.length, hs.map(one))).join('');
  }

  function view() {
    const t = tab(), l = current();
    if (l && document.visibilityState !== 'hidden') { awake(true); if (l.rest && !restTimer) restTimer = setInterval(restTick, 250); }
    const banner = l && t !== 'seance' ? `<button type="button" class="card mb-4 flex min-h-[52px] w-full items-center gap-3 px-4 text-left" data-sport="tab" data-v="seance">${ic('activity', 'h-5 w-5 text-emerald-500')}<span class="flex-1 text-[15px] font-semibold">Séance en cours : ${esc(l.t)}</span>${ic('chevron-right', 'h-4 w-4 muted')}</button>` : '';
    return `<div class="choix max-w-2xl" role="group" aria-label="Partie affichée">${Object.entries(TABS).map(([k, x]) => `<button type="button" class="${k === t ? 'on' : ''}" data-sport="tab" data-v="${k}" aria-pressed="${k === t}">${x}</button>`).join('')}</div>${banner}
      ${t === 'programme' ? programmeHTML() : t === 'progres' ? progresHTML() : t === 'historique' ? `<div class="max-w-3xl">${historiqueHTML()}</div>` : l ? `<div class="max-w-3xl">${seanceHTML()}</div>` : duo(seanceHTML(), recentHTML())}
      <p class="mt-6 flex items-start gap-2 text-xs muted">${ic('info', 'mt-0.5 h-3.5 w-3.5 shrink-0')}Conseils de progression indicatifs : échauffe-toi, garde une technique propre, et demande l’avis d’un médecin en cas de douleur.</p>`;
  }

  /* ---------- Actions ---------- */
  let saveTimer = null;
  const later = () => { clearTimeout(saveTimer); saveTimer = setTimeout(save, 500); };
  const draw = () => { clearTimeout(saveTimer); renderView(); };
  function input(path, v) {
    const [a, b, c, d] = path.split('.');
    if (a === 'plan') {
      const p = sp().plans.find(x => x.id === b); if (!p) return false;
      if (c === 't') { const old = p.t; p.t = S(v, 80); sp().days.forEach(x => { if (old.trim() && key(x.a) === key(old)) x.a = p.t; }); later(); return true; }
      const it = p.items.find(x => x.id === c); if (!it || !['x', 's', 'r', 'kg', 'rest'].includes(d)) return false;
      it[d] = d === 'x' ? S(v, 80) : d === 'r' ? S(v, 12) : d === 'kg' ? numIn(v) : S(String(v).replace(/\D/g, ''), d === 's' ? 2 : 3);
      later(); return true;
    }
    setVal(+a, +b, c, v).forEach(k => { const el = document.querySelector(`[data-sport-in="${+a}.${k}.${c}"]`); if (el) el.value = live.list[+a].sets[k][c]; });
    return false;
  }
  async function on(act, ds) {
    const p = ds.p ? sp().plans.find(x => x.id === ds.p) : null, l = current();
    switch (act) {
      case 'tab': ui.sport = TABS[ds.v] ? ds.v : 'seance'; break;
      case 'exo': ui.sportEx = ds.v; break;
      case 'start':
        if (l && !(await askConfirm({ title: 'Une séance est déjà en cours', text: `« ${l.t} » n’est pas terminée. La remplacer par une nouvelle ?`, ok: 'Remplacer', danger: true }))) return;
        try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (e) {} // le son doit être autorisé par un appui
        start(ds.p); ui.sport = 'seance'; awake(true); if (ui.view !== 'sport') { nav('sport'); return; } break; // lancée depuis l'accueil
      case 'ok': try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (e) {}
        tick(+ds.i, +ds.j); if (live && live.rest && !restTimer) restTimer = setInterval(restTick, 250); break;
      case 'add-set': if (l && l.list[+ds.i]) { const e = l.list[+ds.i], s = e.sets[e.sets.length - 1]; e.sets.push({ ...s, ok: false }); saveLive(); } break;
      case 'del-set': if (l && l.list[+ds.i] && l.list[+ds.i].sets.length > 1) { l.list[+ds.i].sets.pop(); saveLive(); } break;
      case 'del-exo': if (l && l.list[+ds.i]) { l.list.splice(+ds.i, 1); saveLive(); } break;
      case 'add-exo': { const el = fEl('sport-add'); addExo(el ? el.value : ''); break; }
      case 'rest-less': case 'rest-more': if (l && l.rest) { const dt = act === 'rest-more' ? 15000 : -15000; l.rest.end += dt; l.rest.sec = Math.max(1, l.rest.sec + dt / 1000); saveLive(); restTick(); } return;
      case 'rest-skip': if (l) { l.rest = null; saveLive(); } break;
      case 'finish': {
        const r = commit();
        if (!r) { if (await askConfirm({ title: 'Aucune série cochée', text: 'Coche le rond de chaque série faite avant de terminer. Abandonner la séance ?', ok: 'Abandonner', danger: true })) stop(); else return; break; }
        toast('Séance enregistrée', r.pr.length ? `Record${pl(r.pr.length)} : ${r.pr.map(x => x.x).join(', ')} !` : `${r.h.sets.length} séries en ${r.h.min} min.`); break;
      }
      case 'cancel': if (!(await askConfirm({ title: 'Abandonner la séance ?', text: 'Les séries notées seront perdues.', ok: 'Abandonner', danger: true }))) return; stop(); break;
      case 'tpl': { const made = applyTpl(ds.v); save(); ui.sport = 'programme'; toast('Programme ajouté', `${made.map(x => x.t).join(', ')} : ajuste les charges dans « Modifier ».`); break; }
      case 'coach': { const bs = fromCoach().filter(b => !planFor(b.t) || key(planFor(b.t).t) !== key(b.t)); bs.forEach(b => addPlan(b.t, b.items)); save(); ui.sport = 'programme'; toast(`${bs.length} séance${pl(bs.length)} créée${pl(bs.length)}`, 'Tirées de ta fiche « Coach : séances » : vérifie-les dans « Modifier ».'); break; }
      case 'new-plan': { const np = addPlan('Nouvelle séance', [newItem('')]); editing.add(np.id); save(); ui.sport = 'programme'; break; }
      case 'plan-from-day': {
        const T = fmt(today()), name = sp().days[dayIdx(T)].a.trim(), b = fromCoach().find(x => key(x.t) === key(name)) || fromCoach().find(x => planFor(name) === null && key(x.t).includes(key(name)));
        const np = addPlan(name, b ? b.items : [newItem('')]); editing.add(np.id); save(); ui.sport = 'programme'; break;
      }
      case 'edit': if (p) { if (editing.has(p.id)) { editing.delete(p.id); p.items = p.items.filter(it => it.x.trim()); save(); } else editing.add(p.id); } break;
      case 'add-item': if (p) { p.items.push(newItem('')); save(); } break;
      case 'del-item': if (p) { p.items = p.items.filter(it => it.id !== ds.it); save(); } break;
      case 'del-plan': if (p && await askConfirm({ title: `Supprimer « ${p.t} » ?`, text: 'L’historique de tes séances est gardé.', ok: 'Supprimer', danger: true })) { sp().plans = sp().plans.filter(x => x !== p); editing.delete(p.id); save(); } break;
      case 'day': if (p) { const d = sp().days[+ds.i]; if (d) { const on_ = key(d.a) === key(p.t); sp().days[+ds.i] = { a: on_ ? '' : p.t, min: on_ ? '' : String(planMin(p)), done: false }; save(); } } break;
      case 'del-hist': if (await askConfirm({ title: 'Supprimer cette séance ?', text: 'Ses séries et ses records disparaissent de l’historique.', ok: 'Supprimer', danger: true })) { sp().hist = hist().filter(h => h.id !== ds.h); save(); } break;
      default: return;
    }
    draw();
  }
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-sport]'); if (!t) return; e.preventDefault(); on(t.dataset.sport, t.dataset); });
  document.addEventListener('input', e => { const el = e.target.closest && e.target.closest('[data-sport-in]'); if (el) input(el.dataset.sportIn, el.value); });
  document.addEventListener('change', e => { const el = e.target.closest && e.target.closest('[data-sport-in]'); if (el && input(el.dataset.sportIn, el.value)) { clearTimeout(saveTimer); save(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.target && e.target.id === 'sport-add') { e.preventDefault(); on('add-exo', {}); } });

  return { view, exo, range, advise, records, parseLine, fromCoach, applyTpl, addPlan, planFor, planMin, start, addExo, setVal, tick, commit, stop, current, weekDots, setsText, editing, TPL, GROUPS,
    resetLive: () => { live = undefined; } };
})();
