/* Life & Home Hub : Vie perso. Chargé par life-home-hub.html, dans l'ordre des fichiers js/. */
'use strict';

/* ============================================================
   Vie perso : loisirs, proches, sport, repas, projets, Minitaku, carnet
   ============================================================ */
const LIFE = (() => {
  const ic = (n, cls = 'h-4 w-4') => `<i data-lucide="${n}" class="${cls}"></i>`;
  const num = v => Math.max(0, +String(v ?? '').replace(',', '.') || 0);
  const S = (v, n = 300) => String(v ?? '').slice(0, n);
  const D = v => (ISO.test(v || '') ? v : '');
  const arr = (a, f) => (Array.isArray(a) ? a.filter(x => x && typeof x === 'object').map(f) : []);
  const ID = x => cleanId(x.id);
  const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
  const dfDay = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
  const dfDayMonth = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' });
  const monday = d => addDays(d, -((d.getDay() + 6) % 7));
  const weekKey = () => fmt(monday(today()));
  const todayIdx = () => (today().getDay() + 6) % 7;
  const byD = (a, b) => (a.d || '9999').localeCompare(b.d || '9999');

  const REL = { ami: 'Amis', famille: 'Famille', collegue: 'Collègues', autre: 'Autres', memoire: 'En mémoire' };
  const inMemory = p => p.rel === 'memoire'; // proche décédé : on garde sa date, sans âge, cadeau ni « à revoir »
  const PTYPES = {
    voyage: { l: 'Voyage / sortie', icon: 'plane', tone: 'sky' },
    immo: { l: 'Immobilier', icon: 'building-2', tone: 'violet' },
    boulot: { l: 'Boulot', icon: 'briefcase', tone: 'amber' },
    demenagement: { l: 'Déménagement', icon: 'truck', tone: 'orange' },
    demarches: { l: 'Démarches', icon: 'file-text', tone: 'indigo' },
    perso: { l: 'Projet perso', icon: 'sparkles', tone: 'emerald' },
  };
  const SST = {
    repere: { l: 'Repéré', st: 'done' },
    candidature: { l: 'Candidature envoyée', st: 'soon' },
    inscrit: { l: 'Inscrit', st: 'active' },
    fait: { l: 'Fait', st: 'ok' },
    refuse: { l: 'Refusé / annulé', st: 'late' },
  };

  /* ---------- Modèles d'étapes ---------- */
  const T_APPART = [
    'Envoyer le préavis au bailleur (recommandé AR, remise en main propre contre récépissé ou commissaire de justice)',
    'Calculer la date de fin du bail : 3 mois en location vide, 1 mois en meublé ou en zone tendue',
    'Prendre rendez-vous pour l’état des lieux de sortie',
    'Ressortir l’état des lieux d’entrée (et l’inventaire si meublé)',
    'Nettoyer à fond et faire les petites réparations (trous, joints, ampoules)',
    'Relever et photographier les compteurs le jour de l’état des lieux',
    'Résilier l’électricité et le gaz à la date de départ',
    'Résilier ou transférer la box internet, rendre le matériel',
    'Résilier l’eau si le contrat est à ton nom',
    'Résilier ou transférer l’assurance habitation à la fin du bail',
    'Faire suivre le courrier (réexpédition La Poste)',
    'Déclarer la nouvelle adresse sur service-public.fr (impôts, CAF, Assurance maladie, France Travail…)',
    'Changer l’adresse de la carte grise sur le site de l’ANTS (gratuit, sous 1 mois)',
    'Prévenir banque, employeur, mutuelle, assurances et abonnements',
    'Rendre toutes les clés et badges contre un reçu',
    'Récupérer le dépôt de garantie : sous 1 mois si l’état des lieux est conforme, 2 mois sinon',
  ];
  const T_VOYAGE = ['Choisir la destination et les dates', 'Réserver le transport', 'Réserver le logement', 'Vérifier les papiers (carte d’identité, passeport, visa)', 'Assurance voyage ou garanties de la carte bancaire', 'Organiser le courrier, les plantes, les animaux', 'Préparer la valise'];
  const T_IMMO = ['Définir le projet : résidence principale ou investissement, secteur, budget', 'Calculer l’apport disponible', 'Simuler la capacité d’emprunt (endettement max. 35 %, assurance comprise)', 'Rencontrer sa banque et/ou un courtier', 'Obtenir une attestation de financement', 'Visiter des biens', 'Faire une offre d’achat', 'Signer le compromis (10 jours de rétractation)', 'Comparer l’assurance emprunteur', 'Obtenir l’offre de prêt', 'Signer l’acte chez le notaire (frais ≈ 7 à 8 % dans l’ancien)'];
  const T_BOULOT = ['Faire le point : poste, salaire, lieu, télétravail', 'Mettre à jour le CV', 'Mettre à jour le profil LinkedIn', 'Lister les entreprises cibles', 'Activer son réseau', 'Postuler et suivre les candidatures', 'Préparer les entretiens', 'Négocier l’offre (salaire, date d’arrivée)', 'Vérifier son préavis (contrat, convention collective)', 'Démissionner par écrit', 'Récupérer les documents de fin de contrat (certificat de travail, solde de tout compte, attestation France Travail)', 'Vérifier la mutuelle du nouvel employeur'];
  const T_SALON = ['Envoyer la candidature / le dossier exposant', 'Payer le stand et garder la confirmation', 'Vérifier l’assurance responsabilité civile pro', 'Préparer le stock et l’inventaire', 'Étiquettes de prix, présentoirs, nappe, PLV', 'TPE chargé, fond de caisse, QR code de paiement', 'Cartes de visite, flyers, sacs', 'Réserver le trajet et l’hébergement', 'Après le salon : noter les contacts'];
  const PROJECT_TPL = [['voyage', 'Voyage', T_VOYAGE], ['immo', 'Projet immobilier', T_IMMO], ['boulot', 'Changement de boulot', T_BOULOT], ['demenagement', 'Déménagement', T_APPART], ['demarches', 'Démarches', []], ['perso', 'Autre projet', []]];
  const PRESETS = {
    forme: { l: 'Remise en forme', goal: 4, days: [['Renforcement : gainage, squats, pompes', 30], null, ['Cardio : course ou vélo', 30], null, ['Renforcement', 30], ['Marche ou randonnée', 60], null] },
    ski: { l: 'Préparer le ski', goal: 4, days: [['Squats, fentes, chaise contre un mur', 30], null, ['Cardio : vélo ou course', 40], null, ['Gainage et équilibre', 25], ['Marche rapide ou rando', 60], null] },
    course: { l: 'Course à pied', goal: 3, days: [null, ['Footing facile', 35], null, ['Fractionné', 40], null, null, ['Sortie longue', 60]] },
  };
  const IDEAS = ['Escape game', 'Randonnée', 'Concert ou festival', 'Musée ou expo', 'Soirée jeux de société', 'Bowling ou karting', 'Atelier cuisine', 'Patinoire', 'Week-end chez des amis'];
  const DIET = ['Boire de l’eau régulièrement (environ 1,5 L par jour)', 'Au moins 5 fruits et légumes par jour', 'Cuisiner maison la plupart des soirs', 'Limiter les plats ultra-transformés', 'Une source de protéines à chaque repas', 'Préparer les menus de la semaine le dimanche'];
  const MEALS = ['Curry de lentilles corail', 'Poulet rôti et légumes au four', 'Salade quinoa, feta et crudités', 'Omelette et salade verte', 'Chili sin carne', 'Saumon, riz et brocolis', 'Soupe de légumes maison', 'Pâtes complètes au thon et tomates'];
  const DISH_ING = {
    'Curry de lentilles corail': 'Lentilles corail, Lait de coco, Oignon, Tomates concassées, Curry',
    'Poulet rôti et légumes au four': 'Poulet, Pommes de terre, Carottes, Oignons, Herbes de Provence',
    'Salade quinoa, feta et crudités': 'Quinoa, Feta, Concombre, Tomates cerises, Poivron',
    'Omelette et salade verte': 'Œufs, Salade verte, Fromage râpé',
    'Chili sin carne': 'Haricots rouges, Maïs, Tomates concassées, Oignon, Poivron, Riz',
    'Saumon, riz et brocolis': 'Saumon, Riz, Brocolis, Citron',
    'Soupe de légumes maison': 'Poireaux, Carottes, Pommes de terre, Courgettes',
    'Pâtes complètes au thon et tomates': 'Pâtes complètes, Thon, Tomates concassées, Oignon',
  };
  const GIFT_TPL = ['Idées cadeaux', 'Noël'];
  const NOTE_TPL = [['Infos utiles', 'info'], ['Idées cadeaux', 'gift'], ['Noël', 'tree-pine'], ['Tailles et pointures', 'ruler'], ['Contacts utiles', 'phone'], ['Numéros de contrats', 'file-text'], ['Note libre', 'sticky-note']];
  /* Compléments alimentaires : moment de la prise, et suggestions [nom, dose usuelle, moment, note] à ajuster dans la fiche
     (la liste d'un réel Instagram d'aline_dessine, pub MyProtein) */
  const WHEN = { matin: 'Matin', midi: 'Midi', soir: 'Soir', seance: 'Après séance', jour: 'Au choix' };
  const SUPPS = [
    ['Créatine', '3 à 5 g', 'jour', 'Tous les jours, même sans séance : c’est la régularité qui compte. MyProtein (Impact Creatine) : code PIPOUNE pour −10 %.'],
    ['Oméga-3', '1 g', 'midi', 'Surtout si tu manges peu de poisson. Avec un repas.'],
    ['Vitamine D', '1 000 UI', 'midi', 'Avec un repas, surtout d’octobre à mars.'],
    ['Magnésium', '300 mg', 'soir', ''],
    ['Multivitamine', '1 gélule', 'matin', 'Avec le petit-déjeuner.'],
    ['Vitamines cheveux et peau', '1 gélule', 'matin', 'Avec du mycélium dedans, d’après la vidéo : à vérifier sur la boîte.'],
    ['Collagène', '10 g', 'matin', ''],
    ['Ashwagandha', '300 mg', 'soir', ''],
  ];

  /* ---------- Données ---------- */
  const step = t => ({ id: uid(), t, d: '', done: false });
  const item = x => ({ id: ID(x), t: S(x.t), d: D(x.d), done: !!x.done });
  /* Article des courses : d = dernier achat, q = quantité, n = note, r = rayon choisi, l = liste, u = urgent, k = nombre d'achats.
     Avant la version 5 des données, la quantité était dans le nom : « Poivrons (4) ». */
  const article = x => { const m = x.q == null && /^(.+?)\s*\(([^()]{1,60})\)\s*$/.exec(S(x.t)); return { ...item(x), t: m ? m[1] : S(x.t), q: m ? m[2].trim() : S(x.q, 60), n: S(x.n), r: RAYON_ORDER.includes(x.r) ? x.r : '', l: x.l ? cleanId(x.l) : '', u: !!x.u, k: Math.min(9999, Math.max(0, Math.round(+x.k) || 0)) }; };
  /* Projets d'exemple des premières versions, reconnus par l'empreinte de leur texte, si personne n'y a touché */
  const DEMO_PROJECTS = [4072633619, 3175703052, 2238110412];
  const print = t => { let x = 5381; for (const c of t) x = (Math.imul(x, 33) ^ c.codePointAt(0)) >>> 0; return x; };
  const demoProjects = () => state.life.projects.filter(p => !p.date && p.steps.every(s => !s.done && !s.d) && DEMO_PROJECTS.includes(print(JSON.stringify([p.title, p.notes, p.steps.map(s => s.t)]))));
  /* Une série gardée : seulement des nombres positifs (kg, répétitions, secondes, minutes, km) */
  const KINDS = ['charge', 'pdc', 'duree', 'cardio'];
  const setOf = s => { const o = { x: S(s.x, 80) }; for (const k of ['kg', 'r', 'sec', 'min', 'km']) { const v = +s[k]; if (Number.isFinite(v) && v > 0) o[k] = Math.min(Math.round(v * 100) / 100, 99999); } if (KINDS.includes(s.k)) o.k = s.k; return o; };
  function normalizeLife(l) {
    if (l == null || typeof l !== 'object') l = {};
    const sp = l.sport && typeof l.sport === 'object' ? l.sport : {}, co = l.coach && typeof l.coach === 'object' ? l.coach : {};
    const days = Array.from({ length: 7 }, (_, i) => { const d = (Array.isArray(sp.days) && sp.days[i]) || {}; return { a: S(d.a, 120), min: S(d.min, 4), done: !!d.done }; });
    const meals = Array.from({ length: 7 }, (_, i) => { const d = (Array.isArray(l.meals) && l.meals[i]) || {}; return { midi: S(d.midi, 120), soir: S(d.soir, 120) }; });
    return {
      people: arr(l.people, x => ({ id: ID(x), name: S(x.name, 80), rel: REL[x.rel] ? x.rel : 'ami', last: D(x.last), every: S(x.every, 3), birth: D(x.birth), notes: S(x.notes, 300) })),
      outings: arr(l.outings, x => ({ id: ID(x), t: S(x.t, 120), d: D(x.d), who: S(x.who, 120), place: S(x.place, 120), done: !!x.done })),
      ideas: arr(l.ideas, item),
      sport: { goal: S(sp.goal ?? '3', 2), week: D(sp.week), days, log: arr(sp.log, x => ({ w: D(x.w), n: +x.n || 0, goal: +x.goal || 0 })).filter(x => x.w).slice(-26),
        // séances types (exercices, séries, répétitions, charge de départ, repos) et séances faites (séries cochées, records)
        plans: arr(sp.plans, p => ({ id: ID(p), t: S(p.t, 80), items: arr(p.items, x => ({ id: ID(x), x: S(x.x, 80), s: S(x.s, 2), r: S(x.r, 12), kg: S(x.kg, 6), rest: S(x.rest, 3), ...(KINDS.includes(x.k) ? { k: x.k } : {}) })).slice(0, 30) })).slice(0, 40),
        hist: arr(sp.hist, h => ({ id: ID(h), d: D(h.d), t: S(h.t, 80), plan: S(h.plan, 80), min: Math.min(600, Math.max(0, Math.round(+h.min) || 0)), sets: arr(h.sets, setOf).filter(s => s.x).slice(0, 150),
          pr: (Array.isArray(h.pr) ? h.pr : []).map(x => S(x, 80)).slice(0, 30) })).filter(h => h.d).sort((a, b) => a.d.localeCompare(b.d)).slice(-500) },
      diet: arr(l.diet, item), meals, shopping: arr(l.shopping, article), mealIdeas: arr(l.mealIdeas, item),
      lists: arr(l.lists, x => ({ id: ID(x), name: S(x.name, 40), icon: S(x.icon, 8) })), courses: { order: S(l.courses && l.courses.order, 400) }, // autres listes de courses ; ordre des rayons
      coach: { kg: S(co.kg, 6), kcal: S(co.kcal, 6), prot: S(co.prot, 6) }, // objectifs : poids, calories et protéines par jour
      poids: arr(l.poids, x => ({ id: ID(x), d: D(x.d), kg: S(x.kg, 6), cm: S(x.cm, 6) })).slice(-500),
      supps: arr(l.supps, x => ({ id: ID(x), t: S(x.t, 80), dose: S(x.dose, 40), when: Object.hasOwn(WHEN, x.when) ? x.when : 'matin', n: S(x.n, 400), // compléments ; log = jours de prise (60 au plus)
        log: [...new Set((Array.isArray(x.log) ? x.log : []).map(D).filter(Boolean))].sort().slice(-60) })).slice(0, 40),
      habits: arr(l.habits, x => ({ id: ID(x), t: S(x.t, 80), j: [...new Set(S(x.j).replace(/[^0-6]/g, ''))].sort().join('') || '0123456', since: D(x.since), // habitudes : jours prévus (0 = lundi), jours faits (400 au plus)
        log: [...new Set((Array.isArray(x.log) ? x.log : []).map(D).filter(Boolean))].sort().slice(-400) })).slice(0, 40),
      contacts: arr(l.contacts, x => ({ id: ID(x), t: S(x.t, 60), tel: S(x.tel, 30), n: S(x.n, 200) })).slice(0, 60), // « En cas de pépin » : contacts utiles
      dishes: arr(l.dishes, x => ({ id: ID(x), name: S(x.name, 120), ing: S(x.ing, 600) })).filter(x => x.name.trim()),
      projects: arr(l.projects, x => ({ id: ID(x), type: PTYPES[x.type] ? x.type : 'perso', title: S(x.title, 120), date: D(x.date), notes: S(x.notes, 4000), steps: arr(x.steps, item), collapsed: !!x.collapsed })),
      salons: arr(l.salons, x => ({ id: ID(x), name: S(x.name, 120), date: D(x.date), end: D(x.end), place: S(x.place, 120), status: SST[x.status] ? x.status : 'repere', notes: S(x.notes, 4000), steps: arr(x.steps, item) })),
      mkTodo: arr(l.mkTodo, item), mkIdeas: arr(l.mkIdeas, item),
      notes: arr(l.notes, x => ({ id: ID(x), title: S(x.title, 120), body: S(x.body, 20000),
        kind: x.kind === 'gift' || (x.kind == null && GIFT_TPL.includes(x.title)) ? 'gift' : '',
        who: arr(x.who, p => ({ id: ID(p), name: S(p.name, 80), items: arr(p.items, item) })) })),
    };
  }
  /* Nouvelle semaine : on archive le bilan sportif et on décoche les séances */
  function roll() {
    const sp = state.life.sport, w = weekKey();
    if (sp.week === w) return false;
    const planned = sp.days.filter(d => d.a.trim());
    if (sp.week && sp.week < w && planned.length) {
      sp.log.push({ w: sp.week, n: planned.filter(d => d.done).length, goal: planned.length });
      if (sp.log.length > 26) sp.log.splice(0, sp.log.length - 26);
    }
    sp.days.forEach(d => { d.done = false; });
    sp.week = w;
    return true;
  }
  /* Accès par chemin : « projects.<id>.steps.<id>.done », « meals.3.midi »… */
  function walk(path) {
    let o = state.life;
    for (const k of path.split('.')) {
      if (o == null) return undefined;
      o = Array.isArray(o) ? (o.find(x => x && x.id === k) ?? (/^\d+$/.test(k) ? o[+k] : undefined)) : o[k];
    }
    return o;
  }
  const split = p => { const i = p.lastIndexOf('.'); return [p.slice(0, i), p.slice(i + 1)]; };
  function setPath(path, v) {
    const [pp, k] = split(path), o = walk(pp);
    if (!o || typeof o !== 'object' || Array.isArray(o) || !(k in o)) return false;
    o[k] = typeof o[k] === 'boolean' ? !!v : S(v, 20000);
    return true;
  }

  /* ---------- Calculs ---------- */
  function seen(p) {
    if (!p.last || inMemory(p)) return { since: null, late: false, soon: false };
    const since = -daysUntil(p.last), every = num(p.every) * 7;
    return { since, late: every > 0 && since > every, soon: every > 0 && since > every - 7 && since <= every };
  }
  const lateFirst = l => [...l].sort((a, b) => seen(b).late - seen(a).late || inMemory(a) - inMemory(b));
  const relD = d => { const n = daysUntil(d); if (n === 0) return 'aujourd’hui'; if (n === 1) return 'demain'; if (n === -1) return 'hier'; return n > 0 ? `dans ${humanDur(n)}` : `il y a ${humanDur(-n)}`; };
  const dueSt = d => { const n = daysUntil(d); return n < 0 ? 'late' : n <= state.settings.urgentDays ? 'urgent' : n <= state.settings.soonDays ? 'soon' : ''; };
  const overdue = l => l.filter(i => !i.done && i.d && daysUntil(i.d) < 0).length;
  const activeSalon = s => s.status !== 'fait' && s.status !== 'refuse';
  const nextSalon = () => state.life.salons.filter(s => activeSalon(s) && s.date && daysUntil(s.end || s.date) >= 0).sort((a, b) => a.date.localeCompare(b.date))[0];
  const sportStats = () => { const sp = state.life.sport, pl_ = sp.days.filter(d => d.a.trim()), dn = pl_.filter(d => d.done); return { planned: pl_.length, done: dn.length, target: pl_.length || num(sp.goal), mins: sum(dn.map(d => num(d.min))) }; };
  /* Suivi du poids : moyenne des 7 derniers jours, rythme par semaine (tendance sur 4 semaines) et conseil après 3 semaines */
  const nf1 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
  function weightStats() {
    const T = fmt(today()), list = state.life.poids.filter(p => p.d && p.d <= T && num(p.kg)).sort((a, b) => a.d.localeCompare(b.d));
    if (!list.length) return null;
    const kg = p => num(p.kg), last = list[list.length - 1], ago = p => daysBetween(parse(p.d), parse(last.d));
    const week = list.filter(p => ago(p) < 7).map(kg), avg = sum(week) / week.length;
    const pts = list.filter(p => ago(p) <= 28).map(p => [-ago(p), kg(p)]), n = pts.length, span = -pts[0][0];
    let perWeek = null;
    if (n > 2 && span >= 10) {
      const mx = sum(pts.map(p => p[0])) / n, my = sum(pts.map(p => p[1])) / n;
      perWeek = 7 * sum(pts.map(([x, y]) => (x - mx) * (y - my))) / sum(pts.map(([x]) => (x - mx) ** 2));
    }
    const goal = num(state.life.coach.kg), start = kg(list[0]), left = goal ? avg - goal : 0;
    const advice = perWeek == null || span < 20 || left < 0.5 ? '' : perWeek > -0.25 ? 'slow' : perWeek < -1 ? 'fast' : 'ok';
    return { list, last, avg, perWeek, goal, start, left, advice, ratio: goal && start !== goal ? (start - avg) / (start - goal) : 0 };
  }
  function upcomingSteps(days) {
    const l = state.life, out = [];
    const add = (list, path, src, view) => list.forEach(i => { if (!i.done && i.d && daysUntil(i.d) <= days) out.push({ i, path: `${path}.${i.id}`, src, view }); });
    l.projects.forEach(p => add(p.steps, `projects.${p.id}.steps`, p.title || 'Projet', 'projets'));
    l.salons.filter(activeSalon).forEach(s => add(s.steps, `salons.${s.id}.steps`, s.name || 'Salon', 'minitaku'));
    add(l.mkTodo, 'mkTodo', 'Minitaku', 'minitaku');
    return out.sort((a, b) => a.i.d.localeCompare(b.i.d));
  }
  /* ---------- Anniversaires ---------- */
  /* Prochain anniversaire (le 29 février tombe le 28 les années non bissextiles) */
  function nextBirthday(birth) {
    if (!birth) return null;
    const b = parse(birth), T = today();
    const on = y => { const last = new Date(y, b.getMonth() + 1, 0).getDate(); return new Date(y, b.getMonth(), Math.min(b.getDate(), last)); };
    let d = on(T.getFullYear()); if (d < T) d = on(T.getFullYear() + 1);
    const age = b.getFullYear() > 1900 && b < T ? d.getFullYear() - b.getFullYear() : null;
    return { date: fmt(d), days: daysBetween(T, d), age };
  }
  const giftNote = name => (state.life.notes.find(x => x.kind === 'gift' && x.who.some(w => norm(w.name).trim() === norm(name).trim())) || {}).id || '';
  /* Idées cadeaux du carnet pour ce proche (même prénom dans une note « Idées cadeaux ») */
  function giftsFor(name) {
    const n = norm(name).trim(); if (!n) return [];
    return state.life.notes.filter(x => x.kind === 'gift').flatMap(x => x.who.filter(w => norm(w.name).trim() === n).flatMap(w => w.items.filter(i => !i.done)));
  }
  function birthdays(days = 30) {
    return state.life.people.map(p => ({ p, ...(nextBirthday(p.birth) || {}) })).filter(x => x.date && x.days <= days && x.p.name.trim())
      .sort((a, b) => a.days - b.days).map(x => (inMemory(x.p) ? { ...x, memory: true, age: null, gifts: [] } : { ...x, gifts: giftsFor(x.p.name) }));
  }
  /* Vie perso entre deux dates, pour l'année du calendrier et les prochaines dates */
  function between(from, to) {
    const l = state.life, out = [], inside = d => !!d && d >= from && d <= to;
    birthdays(366).forEach(x => inside(x.date) && out.push({ d: x.date, icon: x.memory ? 'heart' : 'cake', tone: x.memory ? 'violet' : 'orange', t: esc(bdayTitle(x)), sub: x.age ? `${x.age} ans` : '', view: 'loisirs' }));
    l.outings.forEach(o => !o.done && inside(o.d) && out.push({ d: o.d, icon: 'calendar-heart', tone: 'sky', t: esc(o.t || 'Sortie'), sub: esc(o.place || ''), view: 'loisirs', recap: 'sortie-' + o.id }));
    l.salons.filter(activeSalon).forEach(s => inside(s.date) && out.push({ d: s.date, icon: 'store', tone: 'violet', t: esc(s.name || 'Salon'), sub: esc(s.place || ''), view: 'minitaku', recap: 'salon-' + s.id }));
    l.projects.forEach(p => inside(p.date) && out.push({ d: p.date, icon: 'rocket', tone: 'indigo', t: esc(p.title || 'Projet'), sub: '', view: 'projets', recap: 'projet-' + p.id }));
    return out;
  }
  const bdayTitle = x => (x.memory ? `Une pensée pour ${x.p.name}` : `Anniversaire ${/^[aeiou]/.test(norm(x.p.name).trim()) ? 'd’' : 'de '}${x.p.name}`);
  const bdayLabel = x => (x.days === 0 ? 'aujourd’hui' : x.days === 1 ? 'demain' : `dans ${humanDur(x.days)}`);

  /* ---------- Courses depuis les menus ---------- */
  const dishOf = name => { const n = norm(name).trim(); return state.life.dishes.find(d => norm(d.name).trim() === n); };
  const ingOf = name => { const d = dishOf(name); return (d && d.ing.trim()) || DISH_ING[Object.keys(DISH_ING).find(k => norm(k) === norm(name).trim())] || ''; };
  const weekDishes = () => { const seen_ = new Map(); state.life.meals.forEach(m => [m.midi, m.soir].forEach(t => { const k = norm(t).trim(); if (k && !seen_.has(k)) seen_.set(k, t.trim()); })); return [...seen_.values()]; };
  /* Articles à ajouter : les ingrédients des plats de la semaine, sans doublon ni ce qui est déjà sur la liste */
  function shoppingFromMenus() {
    const have = new Set(inList('').filter(i => !i.done).map(i => artKey(i.t))), add = new Map(), missing = [];
    for (const dish of weekDishes()) {
      const ing = splitArticles(ingOf(dish));
      if (!ing.length) { missing.push(dish); continue; }
      for (const x of ing) { const { t, q } = parseArticle(x), k = artKey(t); if (!have.has(k)) add.set(k, { t: (add.get(k) || { t }).t, q: addQty((add.get(k) || {}).q, q) }); }
    }
    return { add: [...add.values()].map(x => artText(x.t, x.q)), missing };
  }

  function badge(key) {
    const l = state.life;
    if (key === 'projets') return sum(l.projects.map(p => overdue(p.steps)));
    if (key === 'minitaku') return overdue(l.mkTodo) + sum(l.salons.filter(activeSalon).map(s => overdue(s.steps)));
    return 0;
  }

  /* ---------- Composants ---------- */
  const openSet = new Set();
  const keep = k => `data-keep="${esc(k)}" ${openSet.has(k) ? 'open' : ''}`;
  /* Récap à ouvrir, depuis l'accueil par exemple : « sortie-<id> », « projet-<id> », « menu-2 »… Un seul par famille ; la page défile jusqu'au dernier nommé */
  function openRecap(keys) {
    for (const k of keys.split(' ')) { const family = k.slice(0, k.indexOf('-') + 1); for (const x of [...openSet]) if (x.startsWith(family)) openSet.delete(x); openSet.add(k); ui.recap = k; }
  }
  /* Champ d'une ligne qui s'agrandit si le texte est long (téléphone) ; Entrée valide au lieu d'aller à la ligne */
  const txt = (path, v, attrs = '', cls = 'bare') => `<textarea rows="1" class="line ${cls}" data-life="${path}" enterkeyhint="done" ${attrs}>${esc(v)}</textarea>`;
  const inp = (path, v, attrs = '', cls = 'input') => `<input class="${cls}" data-life="${path}" value="${esc(v ?? '')}" ${attrs} />`;
  const dateIn = (path, v, label) => inp(path, v, `type="date" data-life-r aria-label="${label}"`);
  const check = (path, on, title = 'Fait') => `<label class="case" data-action="rien"><input type="checkbox" class="h-4 w-4 shrink-0 cursor-pointer accent-indigo-600" data-life="${path}" ${on ? 'checked' : ''} title="${title}" aria-label="${title}" /></label>`;
  const del = (path, label = 'Supprimer') => `<button type="button" class="icon-btn h-8 w-8 text-slate-400 hover:text-red-500" data-life-del="${path}" title="${label}" aria-label="${label}">${ic('trash-2', 'h-3.5 w-3.5')}</button>`;
  const addChip = (list, kind, label, icon = 'plus') => `<button type="button" class="fchip" data-life-add="${list}" data-kind="${esc(kind)}">${ic(icon, 'h-3.5 w-3.5')}${label}</button>`;
  /* Vie perso : on lit d'abord, un clic ouvre les champs (propre à l'appareil, refermé en quittant la page) */
  const editing = new Set();
  const closeForms = () => { editing.clear(); Object.assign(shop, { q: '', open: '', all: false }); };
  const field = (label, input, cls = '') => `<label class="block min-w-0 ${cls}"><span class="label">${label}</span>${input}</label>`;
  const formFoot = (path, id) => `<div class="mt-4 flex items-center justify-between gap-2"><button type="button" class="btn btn-ghost px-2.5 !text-red-600 dark:!text-red-400" data-life-del="${path}">${ic('trash-2')}Supprimer</button><button type="button" class="btn btn-primary" data-life-edit="${id}">${ic('check')}Terminé</button></div>`;
  const lineBtn = (id, title, sub, cls = 'muted') => `<button type="button" class="min-w-0 flex-1 rounded-lg py-1.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60" data-life-edit="${id}" title="Modifier"><span class="block text-[15px] font-semibold leading-snug [overflow-wrap:anywhere]">${title}</span>${sub ? `<span class="block text-[13px] leading-snug ${cls}">${sub}</span>` : ''}</button>`;
  const dfMon = new Intl.DateTimeFormat('fr-FR', { month: 'short' });
  const dayTile = (d, tone) => `<span class="grid h-11 w-11 shrink-0 place-content-center rounded-xl text-center ${TONES[tone]}"><b class="block text-base font-extrabold leading-none tabular-nums">${d.getDate()}</b><span class="mt-0.5 block text-[11px] font-semibold leading-none">${dfMon.format(d)}</span></span>`;
  const iconTile = (icon, tone) => `<span class="grid h-11 w-11 shrink-0 place-items-center rounded-xl ${TONES[tone]}">${ic(icon, 'h-5 w-5')}</span>`;
  const adds = (...h) => `<div class="no-scrollbar -mx-4 -mt-2 mb-6 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">${h.join('')}</div>`;
  const sel = (path, v, opts, cls = 'input') => `<select class="${cls}" data-life="${path}" data-life-r>${Object.entries(opts).map(([k, o]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${esc(o.l || o)}</option>`).join('')}</select>`;
  const bar = (v, cls) => `<div class="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-900/5 dark:bg-white/[0.06]"><div class="h-full rounded-full ${cls}" style="width:${Math.round(Math.max(0, Math.min(1, v)) * 100)}%"></div></div>`;
  const pillOf = (st, label) => `<span class="pill ${STATUS[st].pill}"><span class="h-1.5 w-1.5 rounded-full ${STATUS[st].dot}"></span>${label}</span>`;

  const footNote = `<p class="mt-6 flex items-center gap-2 text-xs muted">${ic('lock', 'h-3.5 w-3.5')}Ces données restent dans ce navigateur${SYNC.on() ? ' et dans ton dépôt privé' : ''} et sont incluses dans l’export de sauvegarde.</p>`;
  function dueTag(d, done, cls = 'hidden sm:inline') {
    if (!d || done) return '';
    const n = daysUntil(d);
    return `<span class="shrink-0 text-[11px] ${cls} ${REL_CLS[dueSt(d)] || 'muted'}">${n < 0 ? `En retard de ${humanDur(-n)}` : cap(relD(d))}</span>`;
  }
  function suggest(list, all, n = 6) {
    const have = new Set(state.life[list].map(i => norm(i.t)));
    const left = all.filter(t => !have.has(norm(t))).slice(0, n);
    return left.length ? `<div class="mt-3 flex flex-wrap gap-1.5">${left.map(t => `<button type="button" class="qchip" data-life-push="${list}" data-t="${esc(t)}">+ ${esc(t)}</button>`).join('')}</div>` : '';
  }
  function checklist(path, items, { dates = false, ph = 'Ajouter…', doneLabel = 'Faits' } = {}) {
    const row = it => `<li class="step flex items-center gap-1.5 rounded-lg pl-2 hover:bg-slate-900/[0.025] dark:hover:bg-white/[0.025]">
      ${check(`${path}.${it.id}.done`, it.done)}
      ${txt(`${path}.${it.id}.t`, it.t, `placeholder="…" aria-label="Libellé" title="${esc(it.t)}"`, `bare ${it.done ? 'line-through opacity-60' : ''}`)}
      ${dates ? `${dueTag(it.d, it.done)}<input type="date" class="step-date bare w-[8.6rem] shrink-0 text-xs ${it.d ? '' : 'empty opacity-50'}" data-life="${path}.${it.id}.d" data-life-r value="${it.d}" aria-label="Date (facultative)" title="Date (facultative)" />` : ''}
      ${del(`${path}.${it.id}`)}
    </li>`;
    const todo = items.filter(i => !i.done), done = items.filter(i => i.done);
    return `<ul class="space-y-0.5">${todo.map(row).join('')}</ul>
      <div class="mt-1 flex items-center gap-1.5 pl-2">${ic('plus', 'h-4 w-4 shrink-0 text-slate-400')}<input class="bare" data-life-new="${path}" placeholder="${esc(ph)}" aria-label="${esc(ph)}" enterkeyhint="done" /></div>
      ${done.length ? `<details class="mt-2" ${keep('done-' + path)}><summary class="flex cursor-pointer select-none items-center gap-2 px-2 text-xs font-semibold muted">${ic('circle-check', 'h-3.5 w-3.5 text-emerald-500')}${doneLabel} (${done.length})${ic('chevron-down', 'chev h-3.5 w-3.5 transition')}</summary><ul class="mt-1 space-y-0.5">${done.map(row).join('')}</ul></details>` : ''}`;
  }
  const notesBox = (path, v, k) => `<details class="mt-3 border-t border-slate-200/70 pt-3 dark:border-white/[0.06]" ${keep(k)}><summary class="flex min-w-0 cursor-pointer select-none items-center gap-2 text-xs font-semibold muted">${ic('notebook-pen', 'h-3.5 w-3.5 shrink-0')}<span class="shrink-0">Notes</span>${v.trim() ? `<span class="truncate font-normal">· ${esc(v.trim().split('\n')[0])}</span>` : ''}${ic('chevron-down', 'chev ml-auto h-3.5 w-3.5 shrink-0 transition')}</summary><textarea class="input mt-2 resize-y" rows="4" data-life="${path}" placeholder="Infos, contacts, références…">${esc(v)}</textarea></details>`;

  /* ---------- Récap : un clic déplie ce qu'il faut savoir d'une sortie, d'un projet ou d'un salon (ses notes, les notes du carnet à son nom, ce qu'il reste à faire) ---------- */
  const words = t => norm(t).match(/[a-z]{3,}/g) || [];
  const within = (a, b) => a.length > 0 && a.every(x => b.includes(x));
  /* Notes du carnet sur ce sujet : « Japon : valise » pour le projet « Voyage au Japon » (celles du coach ont leur page) */
  const sheetsFor = title => { const w = words(title); return state.life.notes.filter(n => n.kind !== 'gift' && n.body.trim() && !/^coach\b/.test(norm(n.title)) && within(words(n.title.split(':')[0]), w)); };
  /* Projet qui prépare une sortie : même nom (« Ski » et « Sortie ski »), et pas une autre date */
  function projectOf(o) {
    const w = words(o.t), ok = state.life.projects.filter(p => (!p.date || !o.d || p.date === o.d) && (within(w, words(p.title)) || within(words(p.title), w)));
    return ok.find(p => p.date) || ok[0] || null;
  }
  /* Jour d'un programme de voyage : « J3 · Asakusa… », « Jour 3 : … », « J8 à J10 : … » */
  const DAY_LINE = /^[\s•·*-]*j(?:our)?\s?(\d{1,2})(?:\s?(?:à|au|-|–)\s?j?(?:our)?\s?(\d{1,2}))?\s*[·:–—-]\s*(.+)$/i;
  const linked = t => esc(t).replace(/https?:\/\/(?:(?!&(?:quot|lt|gt|#39);)\S)+/g, u => `<a class="break-all font-semibold text-indigo-600 underline dark:text-indigo-300" href="${u}" target="_blank" rel="noopener noreferrer">${u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</a>`);
  /* Une note à lire : titres en majuscules en gras, liens à cliquer, jours d'un voyage avec leur date si le départ est connu */
  function recapText(text, start = '') {
    const T = fmt(today()), date = n => fmt(addDays(parse(start), n - 1));
    return `<div class="space-y-1 break-words text-sm leading-relaxed">${text.trim().split('\n').map(x => x.trim()).map(x => {
      if (!x) return '<div class="h-1.5"></div>';
      const m = DAY_LINE.exec(x);
      if (m) return `<div class="-mx-1.5 flex items-start gap-2.5 rounded-lg px-1.5 py-0.5 ${start && T >= date(+m[1]) && T <= date(+(m[2] || m[1])) ? 'bg-indigo-500/10 ring-1 ring-inset ring-indigo-500/25" data-now="' : ''}"><span class="chip ${start ? 'min-w-[5.5rem]' : 'min-w-[2.5rem]'} shrink-0 justify-center tabular-nums">J${m[1]}${m[2] ? ` à ${m[2]}` : ''}${start ? ` · ${dfDay.format(parse(date(+m[1])))}` : ''}</span><span class="min-w-0">${linked(m[3])}</span></div>`;
      const h = (/^[A-ZÀ-ÖØ-ÞŒ0-9][A-ZÀ-ÖØ-ÞŒ0-9'’ ,-]{2,}?(?=$| \(| :)/.exec(x) || [''])[0];
      return `<div>${h ? `<b>${esc(h)}</b>` : ''}${linked(x.slice(h.length))}</div>`;
    }).join('')}</div>`;
  }
  const sheetCard = (n, start = '') => `<details class="rounded-xl border border-slate-200/70 px-3 py-2.5 dark:border-white/[0.06]" ${keep('fiche-' + n.id)}><summary class="flex min-h-[28px] cursor-pointer select-none items-center gap-2 text-sm font-semibold">${ic('file-text', 'h-4 w-4 shrink-0 text-sky-500')}<span class="min-w-0 flex-1 truncate">${esc(cap(n.title.replace(/^[^:]*:\s*(?=\S)/, '').trim()) || 'Note')}</span>${ic('chevron-down', 'chev h-4 w-4 shrink-0 transition')}</summary><div class="mt-2">${start && n.body.split('\n').some(x => DAY_LINE.test(x.trim())) ? recapText(n.body, start) : noteHTML(n.body)}</div></details>`; // départ connu : le programme porte ses dates
  /* Étapes à lire et à cocher : les plus pressées d'abord, le reste replié */
  function stepsRead(path, steps, n = 5) {
    const left = steps.filter(x => !x.done).sort(byD), done = steps.filter(x => x.done), cut = left.length > n + 1 ? n : left.length;
    const row = x => `<li class="flex min-h-[3rem] items-center gap-2"><div class="min-w-0 flex-1 py-1"><div class="text-[15px] font-medium leading-snug [overflow-wrap:anywhere] ${x.done ? 'fait' : ''}">${esc(x.t)}</div>${x.d && !x.done ? `<div class="text-[13px] ${REL_CLS[dueSt(x.d)] || 'muted'}">${cap(relD(x.d))}</div>` : ''}</div>${rond(`${path}.${x.id}.done`, x.done)}</li>`;
    const list = a => `<ul class="groupe -mr-2.5">${a.map(row).join('')}</ul>`;
    const more = (k, t, a) => (a.length ? `<details ${keep(k + path)}><summary class="flex min-h-[44px] cursor-pointer select-none items-center gap-1.5 text-sm font-bold text-indigo-600 dark:text-indigo-300">${t}${ic('chevron-down', 'chev h-4 w-4 transition')}</summary>${list(a)}</details>` : '');
    return list(left.slice(0, cut)) + more('reste-', `Voir les ${left.length - cut} autres`, left.slice(cut)) + more('faites-', `${done.length} déjà faite${pl(done.length)}`, done);
  }
  function recapBody({ notes = '', steps = [], path = '', sheets = [], start = '' }) {
    const left = steps.filter(x => !x.done).length;
    return [
      notes.trim() && recapText(notes, start),
      sheets.length && `<div class="space-y-2">${sheets.map(n => sheetCard(n, start)).join('')}</div>`,
      steps.length && `<div><p class="text-[13px] font-semibold muted">${left ? `Il reste ${left} étape${pl(left)}` : 'Tout est prêt'}</p>${stepsRead(path, steps)}</div>`,
    ].filter(Boolean).join('<div class="h-4"></div>');
  }
  const recapEdit = (id, extra = '') => `<div class="mt-4 flex flex-wrap gap-2"><button type="button" class="btn btn-soft" data-life-edit="${id}">${ic('pencil')}Modifier</button>${extra}</div>`;
  /* Le programme d'un voyage au jour n ; une ligne d'un seul jour l'emporte sur « J1 à J7 » */
  const tripPlan = p => [...sheetsFor(p.title).map(n => [n.body, 'fiche-' + n.id]), [p.notes, '']]
    .flatMap(([text, sheet]) => text.split('\n').map(x => DAY_LINE.exec(x.trim())).filter(Boolean).map(m => ({ a: +m[1], b: +(m[2] || m[1]), t: m[3], sheet })))
    .sort((x, y) => x.b - x.a - (y.b - y.a));
  /* Voyages en cours à cette date, avec le programme du jour (au moins le départ) ; une sortie notée au même nom le dit déjà */
  function tripsOn(date) {
    return state.life.projects.filter(p => p.type === 'voyage' && p.date && p.date <= date && daysBetween(parse(p.date), parse(date)) < 90).map(p => {
      const n = daysBetween(parse(p.date), parse(date)) + 1, plan = tripPlan(p), day = plan.find(x => n >= x.a && n <= x.b);
      if ((!day && n > 1) || state.life.outings.some(o => !o.done && o.d === date && projectOf(o) === p)) return null;
      return { p, n, plan: plan.length > 0, t: day ? day.t : '', recap: ('projet-' + p.id + ' ' + (day ? day.sheet : '')).trim() };
    }).filter(Boolean);
  }

  /* ---------- Loisirs & proches ---------- */
  const REL_TONE = { ami: 'sky', famille: 'violet', collegue: 'amber', autre: 'teal', memoire: 'violet' };
  function personLine(p) {
    const s = seen(p), mem = inMemory(p);
    if (editing.has(p.id)) return `<li class="p-3.5 sm:p-4"><div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
        ${field('Prénom', inp(`people.${p.id}.name`, p.name, 'placeholder="Prénom"'), 'col-span-2 sm:col-span-1')}
        ${field('Lien', sel(`people.${p.id}.rel`, p.rel, REL))}${field('Anniversaire', dateIn(`people.${p.id}.birth`, p.birth, 'Date d’anniversaire'))}
        ${mem ? '' : field('Vu le', dateIn(`people.${p.id}.last`, p.last, 'Vu la dernière fois le')) + field('Revoir toutes les', `<div class="relative">${inp(`people.${p.id}.every`, p.every, 'type="number" min="0" max="52" step="1" inputmode="numeric" placeholder="0" data-life-r aria-label="Fréquence souhaitée en semaines"', 'input pr-12 tabular-nums')}<span class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs muted">sem.</span></div>`)}
      </div>${formFoot(`people.${p.id}`, p.id)}</li>`;
    const when = mem ? (p.birth ? `Une pensée le ${dfDay.format(parse(p.birth))}` : 'En mémoire') : s.since == null ? 'Pas encore noté' : s.since < 0 ? `Prévu le ${fmtDate(p.last)}` : s.since === 0 ? 'Vu aujourd’hui' : `Vu il y a ${humanDur(s.since)}`;
    const name = esc(p.name || 'Sans nom');
    return `<li class="ligne ${mem ? 'pr-3' : ''}"><span class="grid h-10 w-10 shrink-0 place-items-center rounded-full text-base font-extrabold ${TONES[REL_TONE[p.rel]] || TONES.teal}">${mem ? ic('heart', 'h-[18px] w-[18px]') : esc((p.name.trim()[0] || '?').toUpperCase())}</span>
      ${lineBtn(p.id, name, `<span class="${s.late ? REL_CLS.urgent : s.soon ? REL_CLS.soon : ''}">${s.late ? `À revoir, ${when.toLowerCase()}` : when}</span>${!mem && num(p.every) ? ` · toutes les ${num(p.every)} sem.` : ''}`)}
      ${mem ? '' : `<button type="button" class="rond" data-life-seen="${p.id}" title="Vu aujourd’hui" aria-label="Vu aujourd’hui : ${name}"><span>${ic('check')}</span></button>`}</li>`;
  }
  function outingLine(o) {
    if (editing.has(o.id)) return `<li class="p-3.5 sm:p-4"><div class="grid grid-cols-2 gap-3">
        ${field('Sortie', inp(`outings.${o.id}.t`, o.t, 'placeholder="Quoi ?"'), 'col-span-2 sm:col-span-1')}${field('Date', dateIn(`outings.${o.id}.d`, o.d, 'Date'), 'col-span-2 sm:col-span-1')}
        ${field('Avec qui', inp(`outings.${o.id}.who`, o.who, 'placeholder="Avec qui ?" list="life-people"'))}${field('Lieu', inp(`outings.${o.id}.place`, o.place, 'placeholder="Où ?"'))}
      </div>${formFoot(`outings.${o.id}`, o.id)}</li>`;
    const sub = [o.d && cap(relD(o.d)), o.who && `avec ${esc(o.who)}`, o.place && esc(o.place)].filter(Boolean).join(' · ');
    const p = projectOf(o), body = recapBody({ ...(p ? { notes: p.notes, steps: p.steps, path: `projects.${p.id}.steps`, start: p.type === 'voyage' ? p.date : '' } : {}), sheets: sheetsFor(`${o.t} ${p ? p.title : ''}`) });
    return `<li class="relative"><details ${keep('sortie-' + o.id)}><summary class="ligne cursor-pointer select-none hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.03]" style="padding-right:3.25rem">${o.d ? dayTile(parse(o.d), 'sky') : iconTile('calendar-heart', 'sky')}<span class="min-w-0 flex-1 py-1.5"><span class="block text-[15px] font-semibold leading-snug [overflow-wrap:anywhere] ${o.done ? 'fait' : ''}">${esc(o.t || 'Sortie')}</span><span class="block text-[13px] leading-snug muted">${sub ? cap(sub) : 'Date à choisir'}</span></span>${ic('chevron-down', 'chev h-4 w-4 shrink-0 muted transition')}</summary>
      <div class="px-4 pb-4 pt-1">${o.d ? `<p class="mb-3 text-sm font-semibold">${cap(dfDayLong.format(parse(o.d)))}</p>` : ''}${body || '<p class="text-sm muted">Pas encore de détail : crée un projet ou une note du carnet au même nom, son programme s’affichera ici.</p>'}${recapEdit(o.id, p ? `<button type="button" class="btn btn-ghost" data-action="nav" data-view="projets" data-recap="projet-${p.id}">${ic('rocket')}Ouvrir le projet</button>` : '')}</div>
    </details><div class="absolute right-1 top-1">${rond(`outings.${o.id}.done`, o.done, 'Sortie faite')}</div></li>`;
  }
  function bdaySection() {
    const l = state.life, up = birthdays(60), withDate = l.people.filter(p => p.birth).length;
    if (!l.people.length) return '';
    const row = x => `<li class="ligne pr-3">${dayTile(parse(x.date), x.days <= 7 && !x.memory ? 'orange' : 'violet')}
        <div class="min-w-0 flex-1 py-1.5"><div class="text-[15px] font-semibold leading-snug [overflow-wrap:anywhere]">${esc(x.p.name)}${x.memory ? ' <span class="font-normal muted">· en mémoire</span>' : x.age ? ` <span class="font-normal muted">· ${x.age} ans</span>` : ''}</div><div class="text-[13px] leading-snug ${x.days <= 7 && !x.memory ? REL_CLS.urgent : 'muted'}">${cap(bdayLabel(x))}</div></div>
        ${x.memory ? '' : x.gifts.length ? `<button type="button" class="btn btn-soft px-2.5 text-xs" data-action="note" data-id="${giftNote(x.p.name)}" title="${esc(x.gifts.map(i => i.t).join(', '))}">${ic('gift')}${x.gifts.length} idée${pl(x.gifts.length)}</button>` : `<button type="button" class="btn btn-ghost px-2.5 text-xs" data-life-giftfor="${x.p.id}" title="Noter des idées cadeaux">${ic('gift')}Cadeaux</button>`}
      </li>`;
    return up.length ? lineGroup('Anniversaires', 'dans les 60 jours', up.map(row)) : `<h2 class="titre-g">Anniversaires</h2><p class="mb-5 px-1 text-sm muted">${withDate ? 'Aucun dans les 60 prochains jours.' : 'Ajoute la date d’anniversaire de tes proches : le hub te préviendra.'}</p>`;
  }
  function viewLoisirs() {
    const l = state.life, alive = l.people.filter(p => !inMemory(p)), late = alive.filter(p => seen(p).late).length;
    const up = l.outings.filter(o => !o.done).sort(byD), past = l.outings.filter(o => o.done).sort((a, b) => byD(b, a));
    return `
    <datalist id="life-people">${l.people.filter(p => p.name && !inMemory(p)).map(p => `<option value="${esc(p.name)}"></option>`).join('')}</datalist>
    <div class="grid items-start gap-x-6 xl:grid-cols-2"><div class="min-w-0">
      ${l.people.length ? lineGroup('Amis et famille', late ? `${late} à revoir` : alive.length ? 'tout le monde est à jour' : '', lateFirst(l.people).map(personLine)) : `<h2 class="titre-g">Amis et famille</h2>${smallEmpty('users', 'Personne pour l’instant', 'Ajoute les gens que tu veux voir plus souvent.')}<div class="h-6"></div>`}
      ${adds(addChip('people', 'ami', 'Ami', 'user-plus'), addChip('people', 'famille', 'Famille', 'user-plus'), addChip('people', 'collegue', 'Collègue', 'user-plus'))}
      ${bdaySection()}
    </div><div class="min-w-0">
      ${up.length ? lineGroup('Sorties prévues', up.length, up.map(outingLine)) : `<h2 class="titre-g">Sorties prévues</h2>${smallEmpty('calendar-heart', 'Rien de prévu', 'Resto, ciné, week-end, sport entre amis…')}<div class="h-6"></div>`}
      ${adds(...[['_', 'Sortie'], ['Resto', 'Resto'], ['Ciné / spectacle', 'Ciné / spectacle'], ['Week-end', 'Week-end'], ['Sport entre amis', 'Sport'], ['Anniversaire', 'Anniversaire']].map(([k, t]) => addChip('outings', k, t)))}
      ${past.length ? `<details class="mb-6" ${keep('outings-past')}><summary class="flex min-h-[44px] cursor-pointer select-none items-center gap-2 px-1 text-sm font-semibold muted">${ic('history')}Sorties faites (${past.length})${ic('chevron-down', 'chev h-4 w-4 transition')}</summary><ul class="card groupe overflow-hidden">${past.map(outingLine).join('')}</ul></details>` : ''}
      <section class="card min-w-0 p-4 sm:p-5">${panelHead('lightbulb', 'amber', 'Idées à essayer', 'Coche quand c’est fait')}
        ${checklist('ideas', l.ideas, { ph: 'Ajouter une idée…', doneLabel: 'Déjà faites' })}
        ${suggest('ideas', IDEAS)}
      </section>
    </div></div>${footNote}`;
  }

  /* ---------- Sport & repas ---------- */
  function weightPanel() {
    const l = state.life, w = weightStats(), signed = v => (v > 0 ? '+' : v < 0 ? '−' : '') + nf1.format(Math.abs(v));
    const rows = [...l.poids].sort((a, b) => (b.d || '9').localeCompare(a.d || '9'));
    const cols = 'grid grid-cols-[minmax(0,1fr)_3.5rem_3.5rem_1.75rem] items-center gap-1.5', cell = (p, k, label) => inp(`poids.${p.id}.${k}`, p[k], `inputmode="decimal" placeholder="—" data-life-r aria-label="${label}"`, 'input px-1 py-1.5 text-center tabular-nums');
    const row = p => `<div class="${cols}">${inp(`poids.${p.id}.d`, p.d, 'type="date" data-life-r aria-label="Date de la pesée"', 'input min-w-0 px-2 py-1.5')}${cell(p, 'kg', 'Poids en kilos')}${cell(p, 'cm', 'Tour de taille en centimètres')}${del(`poids.${p.id}`, 'Supprimer la pesée')}</div>`;
    const target = (k, label, ph) => `<label class="block"><span class="label">${label}</span>${inp('coach.' + k, l.coach[k], `inputmode="decimal" placeholder="${ph}" data-life-r`, 'input px-2 py-1.5 text-center tabular-nums')}</label>`;
    const ADVICE = {
      slow: ['trending-up', 'Ça descend très lentement : enlève environ 150 kcal par jour, ou marche un peu plus.'],
      fast: ['gauge', 'Tu perds vite : ajoute environ 150 kcal par jour pour protéger tes muscles.'],
      ok: ['thumbs-up', 'Bon rythme : ne change rien.'],
    };
    return `<section class="card min-w-0 p-5">${panelHead('scale', 'emerald', 'Suivi du poids', 'Le matin à jeun, 3 fois par semaine : c’est la moyenne qui compte', `<button type="button" class="btn btn-soft shrink-0 px-2.5 py-1.5 text-xs" data-life-add="poids">${ic('plus', 'h-3.5 w-3.5')}Pesée</button>`)}
        <div class="grid grid-cols-3 gap-2">${target('kg', 'Objectif (kg)', '—')}${target('kcal', 'Kcal / jour', '—')}${target('prot', 'Protéines (g)', '—')}</div>
        ${w ? `<div class="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1"><span class="text-2xl font-extrabold tabular-nums">${nf1.format(w.avg)} kg</span><span class="text-xs muted">${[w.list.length > 1 ? `${signed(w.avg - w.start)} kg depuis le début` : 'Point de départ', w.perWeek != null ? `${signed(w.perWeek)} kg par semaine` : '', w.goal ? (w.left > 0 ? `encore ${nf1.format(w.left)} kg` : 'objectif atteint, bravo !') : ''].filter(Boolean).join(' · ')}</span></div>
        ${w.goal ? `<div class="mt-2 flex">${bar(w.ratio, 'bg-emerald-500')}</div>` : ''}
        ${ADVICE[w.advice] ? `<p class="mt-3 flex items-start gap-2 rounded-xl bg-emerald-500/10 px-3 py-2 text-sm">${ic(ADVICE[w.advice][0], 'mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400')}${ADVICE[w.advice][1]}</p>` : ''}
        ${w.list.length > 1 ? `<div class="mt-4">${weightChart(w)}</div>` : ''}` : ''}
        ${rows.length ? `<div class="mt-4 text-center text-[11px] font-semibold muted ${cols}"><span class="text-left">Pesée du</span><span>Poids</span><span>Taille</span></div>` : ''}
        <div class="mt-1.5 space-y-1.5">${rows.slice(0, 4).map(row).join('') || '<p class="text-sm muted">Aucune pesée pour l’instant.</p>'}</div>
        ${rows.length > 4 ? `<details class="mt-3" ${keep('poids-old')}><summary class="flex cursor-pointer select-none items-center gap-2 text-xs font-semibold muted">${ic('history', 'h-3.5 w-3.5')}Pesées précédentes (${rows.length - 4})${ic('chevron-down', 'chev h-3.5 w-3.5 transition')}</summary><div class="mt-2 space-y-1.5">${rows.slice(4).map(row).join('')}</div></details>` : ''}
      </section>`;
  }
  function weightChart(w) {
    return svgChart(w.list.slice(-60).map(p => ({ x: dfDay.format(parse(p.d)), y: num(p.kg), tip: `${fmtDate(p.d)} : ${nf1.format(num(p.kg))} kg` })), { color: '#10b981', goal: w.goal, area: true, label: 'Courbe du poids' });
  }
  /* Compléments : un rond « pris aujourd'hui », la régularité des 7 derniers jours ; un clic ouvre la fiche */
  function takeSupp(id, on) {
    const s = state.life.supps.find(x => x.id === id), T = fmt(today()); if (!s) return;
    s.log = s.log.filter(d => d !== T); if (on) s.log = [...s.log, T].sort().slice(-60);
    refresh();
  }
  /* Compléments nommés, dans l'ordre de la journée, et leur ligne à cocher (accueil et page Habitudes) */
  const supps = () => { const k = Object.keys(WHEN); return state.life.supps.filter(s => s.t.trim()).sort((a, b) => k.indexOf(a.when) - k.indexOf(b.when)); };
  const suppLine = s => { const on = s.log.includes(fmt(today())); return `<li class="flex min-h-[2.75rem] items-center gap-2"><div class="min-w-0 flex-1">${lineTitle(`<span class="${on ? 'fait' : ''}">${esc(s.t)}</span>`)}<p class="truncate text-[13px] leading-snug muted">${[s.dose && esc(s.dose), WHEN[s.when]].filter(Boolean).join(' · ')}</p></div><label class="rond -mr-2"><input type="checkbox" data-supp="${esc(s.id)}" ${on ? 'checked' : ''} aria-label="${esc(s.t)} pris aujourd’hui" /></label></li>`; };
  function suppPanel() {
    const l = state.life, T = fmt(today()), from = fmt(addDays(today(), -6)), order = Object.keys(WHEN);
    const list = [...l.supps].sort((a, b) => order.indexOf(a.when) - order.indexOf(b.when)), left = list.filter(s => !s.log.includes(T)).length;
    const line = s => {
      if (editing.has(s.id)) return `<li class="rounded-xl bg-slate-900/[0.03] p-3 dark:bg-white/[0.04]"><div class="grid grid-cols-2 gap-3">
          ${field('Complément', inp(`supps.${s.id}.t`, s.t, 'placeholder="Créatine, vitamine D…"'), 'col-span-2')}${field('Dose', inp(`supps.${s.id}.dose`, s.dose, 'placeholder="3 g, 1 gélule…"'))}${field('Moment', sel(`supps.${s.id}.when`, s.when, WHEN))}
          ${field('Note', txt(`supps.${s.id}.n`, s.n, 'placeholder="Où l’acheter, code promo, conseil…" aria-label="Note"', 'input'), 'col-span-2')}
        </div>${s.t.trim() ? `<button type="button" class="btn btn-soft mt-3 px-2.5 py-1.5 text-xs" data-life-buy="${esc(s.id)}">${ic('shopping-cart', 'h-3.5 w-3.5')}Ajouter aux courses</button>` : ''}${formFoot(`supps.${s.id}`, s.id)}</li>`;
      const on = s.log.includes(T), n = s.log.filter(d => d >= from && d <= T).length;
      const sub = [s.dose && esc(s.dose), WHEN[s.when], n ? `<span class="${n === 7 ? 'font-semibold text-emerald-600 dark:text-emerald-400' : ''}">${n} j sur 7</span>` : ''].filter(Boolean).join(' · ');
      return `<li class="flex min-h-[3rem] items-center gap-2"><div class="min-w-0 flex-1">${lineBtn(s.id, `<span class="${on ? 'fait' : ''}">${esc(s.t || 'Sans nom')}</span>`, sub)}${s.n.trim() ? `<p class="pb-1.5 text-xs muted [overflow-wrap:anywhere]">${esc(s.n)}</p>` : ''}</div>
        <label class="rond" data-action="rien"><input type="checkbox" data-supp="${esc(s.id)}" ${on ? 'checked' : ''} title="Pris aujourd’hui" aria-label="${esc(s.t || 'Complément')} pris aujourd’hui" /></label></li>`;
    };
    const have = new Set(l.supps.map(s => norm(s.t).trim())), more = SUPPS.filter(c => !have.has(norm(c[0])));
    return `<section class="card mb-5 min-w-0 p-4 sm:p-5">${panelHead('pill', 'violet', 'Compléments', !list.length ? 'Ce que tu prends, coché chaque jour' : left ? `${left} à prendre aujourd’hui` : 'Tout est pris aujourd’hui', `<button type="button" class="btn btn-soft shrink-0 px-2.5 py-1.5 text-xs" data-life-add="supps">${ic('plus', 'h-3.5 w-3.5')}Ajouter</button>`)}
        ${list.length ? `<ul class="space-y-1">${list.map(line).join('')}</ul>` : '<p class="text-sm muted">Coche le rond chaque jour : la régularité de la semaine s’affiche à côté.</p>'}
        ${more.length ? `<div class="mt-3 flex flex-wrap gap-1.5">${more.map(c => `<button type="button" class="qchip" data-life-add="supps" data-kind="${esc(c[0])}">+ ${esc(c[0])}</button>`).join('')}</div>` : ''}
      </section>`;
  }
  /* Paragraphes d'une note du carnet, et celui dont la première ligne ressemble le plus à ce nom (le jour départage) */
  const blocksOf = re => { const note = state.life.notes.find(n => re.test(norm(n.title))); return (note ? note.body : '').split(/\n\s*\n/).map(b => b.trim()).filter(Boolean).map(b => { const [h, ...r] = b.split('\n'); return { h, text: r.join('\n').trim(), w: words(h) }; }); };
  function bestBlock(blocks, name, day = '') {
    const want = words(name), score = b => want.filter(x => b.w.includes(x)).length + (day && b.w.includes(day) ? 0.5 : 0), best = [...blocks].sort((a, b) => score(b) - score(a))[0];
    return best && Math.floor(score(best)) * 2 > want.length ? best : null;
  }
  /* Récap d'un plat : sa recette dans la note « Coach : recettes », sinon ses ingrédients */
  function recipeOf(name) {
    const b = bestBlock(blocksOf(/^coach\b.*recette/).filter(x => x.text), name), ing = ingOf(name);
    return b ? { info: (/\(([^)]+)\)/.exec(b.h) || ['', ''])[1], text: b.text } : ing ? { info: 'ingrédients', text: ing } : null;
  }
  /* Récap d'une séance, tiré de la note « Coach : séances » : le paragraphe dont la première ligne ressemble le plus au nom de la séance.
     Si elle se fait en tours, on y joint la ligne du paragraphe « Par tour » qui vaut à cette date. */
  const BULLET = /^\s*[•\-*]\s*/;
  function sessionOf(title, date) {
    const blocks = blocksOf(/^coach\b.*seance/), best = bestBlock(blocks, title, DAYS[(parse(date).getDay() + 6) % 7].toLowerCase());
    if (!best) return null;
    const all = words(best.h + ' ' + best.text), turn = blocks.find(b => b !== best && /^[^a-z]*par tours?\b/.test(norm(b.h))), lines = turn ? repsLines(turn.text, date) : [], first = lines.find(l => l.from);
    const out = { text: best.text || best.h, when: '', reps: [], start: first ? first.from : '' }, line = all.some(x => /^tours?$/.test(x)) && repsLine(lines, date);
    if (line) {
      const names = lines[0].what.split(','), BARE = /^\d+ ?(?:secondes?|sec|s|minutes?|min|mn)\b/i; // « 30 s » tout court : l'exercice est nommé à la même place sur la première ligne
      const others = blocks.filter(b => b !== best).flatMap(b => b.w).filter(x => !all.includes(x)); // « burpees » nommé par une autre séance seulement : pas pour celle-ci
      out.when = line.when; out.reps = line.what.split(',').map((x, i) => { x = x.trim(); return x && !x.replace(BARE, '').trim() && names[i] ? x + names[i].trim().replace(BARE, '') : x; }).filter(x => x && !words(x).some(y => others.includes(y)));
    }
    return out;
  }
  /* « 14 au 27 décembre : … », « Ensuite : … » : chaque ligne avec ses dates */
  function repsLines(text, date) {
    const month = t => MONTHS_FR.findIndex(m => norm(t).startsWith(m)), limit = fmt(addDays(parse(date), 90)), y = parse(date).getFullYear();
    let last = ''; // les lignes se suivent : la première dit l'année, les autres viennent après elle
    return text.split('\n').map(x => x.replace(BULLET, '')).filter(x => x.includes(':')).map(x => {
      const i = x.indexOf(':'), when = x.slice(0, i).trim(), what = x.slice(i + 1).trim(), m = /(\d{1,2})(?:er)?(?: ([a-z]+))? au (\d{1,2})(?:er)? ([a-z]+)/.exec(norm(when));
      if (!m || month(m[4]) < 0) return { what, when: '' };
      const m2 = month(m[4]), m1 = m[2] ? month(m[2]) : m2;
      const years = [y + 1, y, y - 1].map(v => [fmt(new Date(v - (m1 > m2 ? 1 : 0), m1, +m[1])), fmt(new Date(v, m2, +m[3]))]);
      const [from, to] = (last ? years.reverse().find(r => r[0] > last) : years.find(r => r[0] <= limit)) || years[0];
      last = from;
      return { what, when, from, to };
    });
  }
  /* La ligne en cours, sinon la première à venir, sinon la dernière */
  function repsLine(lines, date) {
    const dated = lines.filter(l => l.from), started = dated.filter(l => l.from <= date);
    if (dated.length && dated.every(l => l.to < date)) return lines[lines.length - 1];
    return started[started.length - 1] || lines[0] || null;
  }
  /* ---------- Séance guidée : étapes à cocher, chrono, validation automatique ---------- */
  /* Durée écrite dans un texte, en secondes : « 45 s », « 1 min 30 », « 15 min de marche » */
  const secsOf = t => { const m = /(\d{1,4}) ?(?:(?:minutes?|min|mn)\b(?: ?(\d{1,2})\b)?|(?:secondes?|sec|s)\b)/.exec(norm(t)); return !m ? 0 : /^\d+ ?m/.test(m[0]) ? +m[1] * 60 + (+m[2] || 0) : +m[1]; };
  const durText = n => [Math.floor(n / 60) && `${Math.floor(n / 60)} min`, n % 60 && (n < 60 ? `${n} s` : n % 60)].filter(Boolean).join(' ');
  const clockText = n => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
  /* Les étapes d'une séance, groupées par tour (circuit) ou par exercice (séries), un repos entre chaque.
     « 3 tours », « 3 × 10 », « 45 s de repos » se lisent dans la fiche ; sans repos indiqué : 1 min en circuit, 1 min 30 en séries. */
  function stepsOf(r, date) {
    const n = norm(r.text), all = r.text.split('\n').map(x => x.trim()).filter(Boolean), bullets = all.filter(x => BULLET.test(x)).map(x => x.replace(BULLET, ''));
    const turns = Math.min(20, +(/(\d+) tours?\b/.exec(n) || [])[1] || 0), sets = /(\d+) ?[x×] ?(\d+)/.exec(n), said = secsOf((/[^.,;:\n]* de repos\b|\brepos ?:? ?\d[^.,;\n]*/.exec(n) || [''])[0]);
    const listed = (/tours?\s*:\s*([^.\n]+)/i.exec(r.text) || [])[1], work = (t, sec = secsOf(t)) => ({ t: cap(t), sec }), pause = sec => ({ t: 'Repos', sec, rest: true });
    let groups = [], lines = all;
    if (turns) {
      const items = r.reps.length ? r.reps : listed ? listed.split(',').map(x => x.trim()).filter(Boolean) : bullets, rest = said || 60;
      if (items.length) groups = Array.from({ length: turns }, (_, k) => ({ label: `Tour ${k + 1}`, steps: items.flatMap(x => [work(x), pause(rest)]) }));
      if (items === bullets) lines = all.filter(x => !BULLET.test(x));
    } else if (bullets.length) {
      // « 2 séries seulement les deux premières semaines » (du début du programme) ou « … jusqu'au 27 décembre »
      const few = /(\d+) series? seulement (?:les (\d+|deux|trois|quatre) premieres semaines|jusqu.au (\d{1,2})(?:er)? ([a-z]+))/.exec(n), mo = few && few[3] ? MONTHS_FR.findIndex(m => few[4].startsWith(m)) : -1;
      const until = !few ? '' : few[3] ? (mo < 0 ? '' : [1, 0, -1].map(k => fmt(new Date(parse(date).getFullYear() + k, mo, +few[3]))).find(x => x <= fmt(addDays(parse(date), 90)))) : r.start && fmt(addDays(parse(r.start), (+few[2] || { deux: 2, trois: 3, quatre: 4 }[few[2]]) * 7 - 1));
      const nb = !sets ? 1 : Math.min(10, until && date <= until ? +few[1] : +sets[1]), rest = said || (sets ? 90 : 0);
      groups = bullets.map(b => {
        const sec = secsOf(b), i = b.indexOf(':'), steps = sec || !sets ? [work(i > 0 && sec ? b.slice(i + 1).trim() : b, sec)] : Array.from({ length: nb }, (_, k) => work(`Série ${k + 1} : ${sets[2]} répétitions`, 0));
        return { label: sec && i > 0 ? b.slice(0, i).trim() : b, steps: steps.flatMap(x => (rest ? [x, pause(rest)] : [x])) };
      });
      if (!sets) groups = [{ label: 'Étapes', steps: groups.flatMap(g => g.steps) }];
      lines = all.filter(x => !BULLET.test(x));
    }
    if (groups.length) groups[groups.length - 1].steps = groups[groups.length - 1].steps.filter((x, i, l) => !x.rest || i < l.length - 1);
    let i = 0;
    groups.forEach(g => g.steps.forEach(x => { x.i = i++; }));
    return { groups, list: groups.flatMap(g => g.steps), intro: lines.join('\n') };
  }
  /* Étapes cochées et chrono : propres à l'appareil et à la semaine en cours (seule la séance validée se synchronise) */
  const SEANCE_KEY = 'lifehomehub.seance.v1';
  let okSteps = {}, chrono = null, chronoTimer = null, audio = null, screenLock = null; // chrono : { date, i, sec, end (instant de fin, 0 en pause), left }
  const thisWeek = d => ISO.test(d) && d >= weekKey() && d <= fmt(addDays(monday(today()), 6));
  function readSteps() {
    let p = null; try { p = JSON.parse(localStorage.getItem(SEANCE_KEY)); } catch (e) {}
    okSteps = {}; chrono = null;
    if (!p || typeof p !== 'object') return;
    for (const [d, x] of Object.entries(p.ok || {})) if (thisWeek(d) && x && Array.isArray(x.ok)) okSteps[d] = { sig: +x.sig || 0, ok: x.ok.filter(Number.isInteger) };
    const c = p.chrono;
    if (c && thisWeek(c.date) && Number.isInteger(c.i) && c.sec > 0) { chrono = { date: c.date, i: c.i, sec: +c.sec, end: +c.end || 0, left: +c.left || 0 }; chronoStart(); }
  }
  function saveSteps() {
    for (const d in okSteps) if (!thisWeek(d)) delete okSteps[d];
    try { localStorage.setItem(SEANCE_KEY, JSON.stringify({ ok: okSteps, chrono })); } catch (e) {}
  }
  /* La séance d'un jour de la semaine, avec ses étapes cochées (elles repartent de zéro si la fiche change) */
  function sessionFor(date) {
    const day = thisWeek(date) && state.life.sport.days[dayIdx(date)], r = day && day.a.trim() ? sessionOf(day.a, date) : null;
    if (!r) return null;
    const x = stepsOf(r, date), sig = print(x.list.map(e => e.t + e.sec).join('|')), saved = okSteps[date];
    return { ...x, day, date, r, sig, ok: new Set(saved && saved.sig === sig ? saved.ok.filter(i => i < x.list.length) : []) };
  }
  function markStep(date, i, on) {
    const e = sessionFor(date);
    if (chrono && chrono.date === date && chrono.i === i) chronoStop();
    if (!e || !e.list[i]) { saveSteps(); return; }
    const was = e.ok.size === e.list.length;
    if (on) e.ok.add(i); else e.ok.delete(i);
    const full = e.ok.size === e.list.length;
    okSteps[date] = { sig: e.sig, ok: [...e.ok] };
    saveSteps();
    if (full !== e.day.done && (full || was)) { e.day.done = full; refresh(); if (full) toast('Séance validée', `${e.day.a.trim()} : bravo !`); }
    else redrawSession(date);
  }
  function resetSession(date) {
    const old = okSteps[date], e = sessionFor(date), done = e && e.day.done;
    if (!e) return;
    delete okSteps[date]; chronoStop(); saveSteps(); e.day.done = false; refresh();
    toast('Séance remise à zéro', '', () => { okSteps[date] = old; saveSteps(); e.day.done = done; refresh(); }, 'info');
  }
  /* Réaffiche la page sans bouger, puis amène l'étape suivante à l'écran (sauf pendant une saisie) */
  function redrawSession(date) {
    const a = document.activeElement;
    if (ui.view !== 'forme' || (a && fEl('view').contains(a) && a.matches('textarea, input:not([type="checkbox"])'))) return;
    const y = fEl('main').scrollTop, f = a && a.dataset && a.dataset.etape; renderView(); fEl('main').scrollTop = y;
    const back = f && document.querySelector(`[data-etape="${CSS.escape(f)}"]`); if (back) back.focus({ preventScroll: true });
    const next = document.querySelector(`[data-suite="${date}"]`), box = next && next.getBoundingClientRect();
    if (box && box.height && (box.top < 90 || box.bottom > innerHeight - 130)) next.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  const chronoLeft = () => (chrono.end ? Math.max(0, Math.ceil((chrono.end - Date.now()) / 1000)) : chrono.left);
  function chronoStart() { clearInterval(chronoTimer); if (chrono && chrono.end) chronoTimer = setInterval(chronoTick, 250); }
  function chronoStop() { chrono = null; clearInterval(chronoTimer); keepAwake(false); }
  /* Lance le chrono d'une étape, le met en pause ou le reprend */
  function chronoPlay(date, i) {
    const e = sessionFor(date), x = e && e.list[i]; if (!x || !x.sec) return;
    if (chrono && chrono.date === date && chrono.i === i) { const left = chronoLeft(); chrono = { ...chrono, left, end: chrono.end ? 0 : Date.now() + left * 1000 }; }
    else chrono = { date, i, sec: x.sec, left: x.sec, end: Date.now() + x.sec * 1000 };
    try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (err) {} // le son doit être autorisé par un clic
    keepAwake(!!chrono.end); chronoStart(); saveSteps(); redrawSession(date);
  }
  function chronoTick() {
    if (!chrono || !chrono.end) return;
    const left = chronoLeft(), { date, i, sec, end } = chrono;
    if (left > 0) {
      document.querySelectorAll('[data-chrono]').forEach(n => { n.textContent = clockText(left); });
      document.querySelectorAll('[data-chrono-bar]').forEach(n => { n.style.width = `${100 - left / sec * 100}%`; });
      return;
    }
    if (Date.now() - end < 60000) ring();
    markStep(date, i, true);
  }
  function ring() {
    try { if (navigator.vibrate) navigator.vibrate([250, 120, 250, 120, 400]); } catch (e) {}
    try {
      [880, 880, 1175].forEach((hz, k) => {
        const o = audio.createOscillator(), g = audio.createGain(), at = audio.currentTime + k * 0.25;
        o.frequency.value = hz; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.5, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
        o.connect(g); g.connect(audio.destination); o.start(at); o.stop(at + 0.22);
      });
    } catch (e) {}
  }
  /* Garde l'écran du téléphone allumé pendant le chrono */
  async function keepAwake(on) {
    try {
      if (!on) { const l = screenLock; screenLock = null; if (l) await l.release(); return; }
      if (screenLock && !screenLock.released) return;
      screenLock = await navigator.wakeLock.request('screen');
      if (!chrono || !chrono.end) keepAwake(false); // arrêté entre-temps
    } catch (e) {}
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && chrono && chrono.end) { chronoTick(); if (chrono) keepAwake(true); } });
  function stepRow(e, x, next) {
    const id = `${e.date}:${x.i}`, done = e.ok.has(x.i), live = !done && chrono && chrono.date === e.date && chrono.i === x.i, going = live && chrono.end, left = live ? chronoLeft() : 0;
    const label = x.rest ? `Repos <span class="tabular-nums">${durText(x.sec)}</span>` : esc(x.t);
    return `<li class="relative flex min-h-[44px] items-center gap-2 rounded-xl pl-3 ${next || live ? 'bg-indigo-500/10' : ''}" ${next ? `data-suite="${e.date}"` : ''}>
        ${x.rest ? ic('timer', `h-4 w-4 shrink-0 ${done ? 'opacity-50' : 'text-sky-500'}`) : ''}<span class="min-w-0 flex-1 text-sm [overflow-wrap:anywhere] ${done ? 'fait' : x.rest ? 'muted' : 'font-semibold'}">${label}</span>
        ${live ? `<span class="text-lg font-bold tabular-nums text-indigo-700 dark:text-indigo-300" data-chrono role="timer">${clockText(left)}</span>` : ''}
        ${x.sec && !done ? `<button type="button" class="icon-btn ${next || live ? '!bg-indigo-600 !text-on' : ''}" data-life-chrono="${id}" title="${going ? 'Pause' : 'Lancer le chrono'}" aria-label="${going ? 'Pause' : 'Lancer le chrono'}">${ic(going ? 'pause' : 'play')}</button>` : ''}
        <label class="rond" data-action="rien"><input type="checkbox" data-etape="${id}" ${done ? 'checked' : ''} title="Étape faite" aria-label="${esc(x.t)} : étape faite" /></label>
        ${live ? `<span class="pointer-events-none absolute inset-x-3 bottom-0 h-1 overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10"><span class="block h-full bg-indigo-500" data-chrono-bar style="width:${100 - left / chrono.sec * 100}%"></span></span>` : ''}
      </li>`;
  }
  function sessionHTML(date) {
    const e = sessionFor(date), n = e.list.length, intro = e.intro ? `<div class="whitespace-pre-line break-words text-sm leading-relaxed">${esc(e.intro)}</div>` : '';
    if (!n) return intro;
    const next = e.list.find(x => !e.ok.has(x.i)), k = e.ok.size, when = e.r.when && e.r.reps.length ? `Du ${esc(e.r.when)}` : '';
    return `${intro}${when ? `<p class="mt-1 text-xs muted">${when}</p>` : ''}
      <div class="mb-2 mt-3 flex min-h-[32px] items-center gap-2 text-xs muted">${bar(k / n, k === n ? 'bg-emerald-500' : 'bg-indigo-500')}<span class="shrink-0 tabular-nums">${k}/${n}</span>${k ? `<button type="button" class="btn btn-ghost -my-1 shrink-0 px-2 text-xs" data-life-seance0="${date}">${ic('rotate-ccw', 'h-3.5 w-3.5')}Recommencer</button>` : ''}</div>
      <div class="space-y-1.5">${e.groups.map(g => {
        const d = g.steps.filter(x => e.ok.has(x.i)).length, all = d === g.steps.length;
        return `<details class="rounded-xl border border-slate-200/70 dark:border-white/[0.07]" ${next && g.steps.includes(next) ? 'open' : ''}><summary class="flex min-h-[44px] cursor-pointer select-none items-center gap-2 px-3 text-sm font-bold">${all ? ic('circle-check', 'h-4 w-4 shrink-0 text-emerald-500') : ''}<span class="min-w-0 flex-1 [overflow-wrap:anywhere] ${all ? 'muted' : ''}">${esc(g.label)}</span><span class="shrink-0 text-xs font-medium tabular-nums muted">${d}/${g.steps.length}</span>${ic('chevron-down', 'chev h-4 w-4 shrink-0 transition')}</summary><ul class="space-y-0.5 pb-1">${g.steps.map(x => stepRow(e, x, x === next)).join('')}</ul></details>`;
      }).join('')}</div>`;
  }
  /* Fiches du coach : les notes du carnet dont le titre commence par « Coach » */
  function sheetsPanel() {
    const sheets = state.life.notes.filter(n => /^coach\b/.test(norm(n.title)));
    if (!sheets.length) return '';
    return `<section class="card min-w-0 p-5">${panelHead('clipboard-list', 'sky', 'Fiches du coach', 'Séances, recettes et organisation', linkBtn('data-action="nav" data-view="carnet"', 'Modifier'))}
        <div class="space-y-2">${sheets.map(n => sheetCard(n)).join('')}</div>
      </section>`;
  }
  const FORME_TABS = { jour: 'Aujourd’hui', menus: 'Menus', poids: 'Poids' }; // les séances ont leur page « Sport »
  const shortDay = d => `<span class="sm:hidden">${d.slice(0, 3)}.</span><span class="hidden sm:inline">${d}</span>`;
  /* Onglet « Aujourd'hui » : la séance, les repas et les bonnes habitudes du jour */
  function formeJour() {
    const l = state.life, ti = todayIdx(), d = l.sport.days[ti], [midi, soir] = mealsOf(fmt(today()));
    const now = sessionFor(fmt(today())), go = now && now.list.length && !d.done ? (now.ok.size ? `Reprendre la séance (${now.ok.size}/${now.list.length})` : 'Commencer la séance') : '';
    const goals = [num(l.coach.kcal) && `${nfInt.format(num(l.coach.kcal))} kcal`, num(l.coach.prot) && `${nfInt.format(num(l.coach.prot))} g de protéines`].filter(Boolean).join(' · ');
    const meal = (icon, label, t) => `<li class="ligne pr-3" ${toForme('menus', ti)}>${iconTile(icon, 'orange')}<div class="min-w-0 flex-1"><div class="text-[13px] leading-snug muted">${label}</div>${lineTitle(t ? esc(t) : '<span class="font-medium muted">Pas encore choisi</span>')}</div></li>`;
    const shop = l.shopping.filter(i => !i.done).length;
    return `<div class="grid items-start gap-x-6 xl:grid-cols-2"><div class="min-w-0">
      <section class="card mb-5 p-4 sm:p-5">
        <div class="flex items-center gap-3">${iconTile(d.a.trim() ? 'dumbbell' : 'sofa', d.a.trim() ? 'emerald' : 'indigo')}<div class="min-w-0 flex-1 ${d.a.trim() ? 'cursor-pointer' : ''}" ${d.a.trim() ? toForme('seances', ti) : ''}><p class="text-[13px] leading-snug muted">Séance du jour</p><h2 class="text-xl font-extrabold leading-snug [overflow-wrap:anywhere] ${d.done ? 'fait' : ''}">${d.a.trim() ? esc(d.a) : 'Repos'}</h2>${d.a.trim() && num(d.min) ? `<p class="text-sm muted">${num(d.min)} minutes</p>` : ''}</div>${d.a.trim() ? rond(`sport.days.${ti}.done`, d.done, 'Séance faite') : ''}</div>
        ${go ? `<button type="button" class="btn btn-primary mt-4 min-h-[48px] w-full" data-action="forme" data-value="seances" data-recap="seance-${ti}">${ic('play')}${go}</button>` : ''}
        ${SPORT.weekDots()}
      </section>
      ${lineGroup('Au menu', goals, [meal('sun', 'Midi', midi), meal('moon', 'Soir', soir)])}
      <button type="button" class="card mb-5 flex min-h-[56px] w-full items-center gap-3 px-4 text-left" data-action="nav" data-view="courses">${ic('shopping-cart', 'h-5 w-5 text-indigo-600 dark:text-indigo-300')}<span class="flex-1 text-[15px] font-semibold">${shop ? `${shop} article${pl(shop)} à acheter` : 'Rien à acheter'}</span>${ic('chevron-right', 'h-5 w-5 muted')}</button>
    </div><div class="min-w-0">
      ${suppPanel()}
      <section class="card min-w-0 p-4 sm:p-5">${panelHead('salad', 'emerald', 'Objectifs alimentaires', 'Tes bonnes habitudes du moment')}
        ${checklist('diet', l.diet, { ph: 'Ajouter un objectif…', doneLabel: 'Bien installés' })}${suggest('diet', DIET, 4)}</section>
    </div></div>`;
  }
  function formeSeances() {
    const sp = state.life.sport, ti = todayIdx(), st = sportStats(), log = sp.log.slice(-8).reverse();
    const week = parse(weekKey());
    const dayForm = (d, i, k) => `<div class="grid grid-cols-[1fr_6rem] gap-3">${field('Séance', txt(`sport.days.${i}.a`, d.a, `placeholder="Repos" data-life-r aria-label="Séance du ${DAYS[i].toLowerCase()}"`, 'input'))}${field('Minutes', inp(`sport.days.${i}.min`, d.min, `type="number" min="0" max="600" step="5" inputmode="numeric" placeholder="—" data-life-r aria-label="Durée du ${DAYS[i].toLowerCase()} en minutes"`, 'input tabular-nums'))}</div>
        <div class="mt-3 flex items-center justify-between gap-2"><span class="text-xs muted">Le détail vient de la note « Coach : séances » du carnet.</span><button type="button" class="btn btn-primary shrink-0" data-life-edit="${k}">${ic('check')}Terminé</button></div>`;
    const dayRow = (d, i) => {
      const k = 'seance-' + i, a = d.a.trim(), min = a && num(d.min) ? `${num(d.min)} min` : '', form = editing.has(k), date = fmt(addDays(week, i)), r = a && sessionOf(a, date);
      return `<div class="relative rounded-xl ${i === ti ? 'bg-indigo-500/[0.07] ring-1 ring-inset ring-indigo-500/25' : ''}"><details ${keep(k)}>
        <summary class="grid min-h-[44px] cursor-pointer select-none grid-cols-[2.75rem_1fr_auto] items-center gap-2 rounded-xl py-1.5 pl-2 pr-12 transition hover:bg-slate-900/[0.03] sm:grid-cols-[6rem_1fr_auto] dark:hover:bg-white/[0.03]">
          <span class="text-sm font-semibold ${i === ti ? 'text-indigo-700 dark:text-indigo-300' : ''}">${shortDay(DAYS[i])}</span>
          <span class="min-w-0 text-sm [overflow-wrap:anywhere] ${!a ? 'muted' : d.done ? 'line-through opacity-60' : ''}">${a ? esc(a) : 'Repos'}${min ? `<span class="block text-xs muted sm:hidden">${min}</span>` : ''}</span>
          <span class="flex items-center gap-2 text-xs tabular-nums muted"><span class="hidden sm:inline">${min}</span>${ic('chevron-down', 'chev h-4 w-4 transition')}</span>
        </summary>
        <div class="px-2 pb-3 pt-1 sm:pl-[7rem]">${form ? dayForm(d, i, k) : `${r ? sessionHTML(date) : a ? '<p class="text-sm muted">Pas de détail pour cette séance dans la note « Coach : séances ».</p>' : ''}<button type="button" class="btn btn-ghost -ml-2 mt-1 px-2 text-xs" data-life-edit="${k}">${ic(a ? 'pencil' : 'plus', 'h-3.5 w-3.5')}${a ? 'Modifier' : 'Ajouter une séance'}</button>`}</div>
      </details>${a ? `<div class="absolute right-0 top-0">${rond(`sport.days.${i}.done`, d.done, 'Séance faite')}</div>` : ''}</div>`;
    };
    return `<div class="grid items-start gap-5 xl:grid-cols-2">
      <section class="card min-w-0 p-4 sm:p-5">${panelHead('dumbbell', 'emerald', 'Programme sportif', `Semaine du ${dfDay.format(parse(sp.week || weekKey()))} · se remet à zéro chaque lundi`)}
        <div class="mb-3 flex flex-wrap items-center gap-3">${st.planned ? '' : `<label class="flex items-center gap-2 text-xs font-semibold muted">Objectif<input class="input w-16 px-2 py-1.5 text-center tabular-nums" type="number" min="0" max="14" inputmode="numeric" data-life="sport.goal" data-life-r value="${esc(sp.goal)}" aria-label="Objectif de séances par semaine" />séances / semaine</label>`}
          <div class="flex min-w-[10rem] flex-1 items-center gap-2 text-xs muted">${bar(st.target ? st.done / st.target : 0, st.target && st.done >= st.target ? 'bg-emerald-500' : 'bg-indigo-500')}<span class="shrink-0 tabular-nums">${st.done}/${st.target}${st.mins ? ` · ${st.mins} min` : ''}</span></div></div>
        <div class="space-y-0.5">${sp.days.map(dayRow).join('')}</div>
        <div class="mt-4 flex flex-wrap items-center gap-2"><span class="text-xs font-semibold muted">Modèles :</span>${Object.entries(PRESETS).map(([k, p]) => `<button type="button" class="fchip" data-life-preset="${k}">${ic('wand-sparkles', 'h-3.5 w-3.5')}${p.l}</button>`).join('')}${st.planned ? `<button type="button" class="fchip" data-life-clear="sport">${ic('eraser', 'h-3.5 w-3.5')}Vider</button>` : ''}</div>
        ${log.length ? `<div class="mt-4 border-t border-slate-200/70 pt-3 dark:border-white/[0.06]"><p class="mb-2 text-xs font-semibold muted">Semaines précédentes</p><div class="flex flex-wrap gap-1.5">${log.map(w => `<span class="chip ${w.goal && w.n >= w.goal ? '!bg-emerald-500/15 !text-emerald-700 dark:!text-emerald-300' : ''}" title="Semaine du ${fmtDate(w.w)}">${dfDay.format(parse(w.w))} · ${w.n}${w.goal ? '/' + w.goal : ''}</span>`).join('')}</div></div>` : ''}
      </section>${sheetsPanel()}</div>
    <p class="mt-5 flex items-start gap-2 text-xs muted">${ic('info', 'mt-0.5 h-3.5 w-3.5 shrink-0')}Programmes et objectifs indicatifs : en cas de douleur ou de problème de santé, demande l’avis d’un médecin avant de reprendre le sport.</p>`;
  }
  function formeMenus() {
    const l = state.life, ti = todayIdx(), dishes = weekDishes();
    const mon = parse(weekKey());
    const dish = (i, k, icon, color, label, v) => `<label class="flex min-w-0 items-center gap-1 rounded-xl sm:bg-slate-900/[0.03] sm:pl-2.5 sm:dark:bg-white/[0.04]"><span class="grid w-6 shrink-0 place-items-center ${color}" title="${label}">${ic(icon)}</span>${txt(`meals.${i}.${k}`, v, `placeholder="À prévoir" aria-label="${label}, ${DAYS[i].toLowerCase()}"`, 'bare font-medium sm:py-2.5')}</label>`;
    const recipe = (label, t) => { const r = t && recipeOf(t); return t ? `<div><p class="text-sm font-semibold">${label} : ${esc(t)}${r && r.info ? `<span class="font-normal muted"> · ${esc(r.info)}</span>` : ''}</p><p class="mt-0.5 whitespace-pre-line break-words text-sm leading-relaxed ${r ? '' : 'muted'}">${r ? esc(r.text) : 'Pas de recette notée.'}</p></div>` : ''; };
    /* Un jour : sa date à gauche ; midi au-dessus du soir sur téléphone, côte à côte sur grand écran ; la flèche déplie les recettes */
    const mealRow = (m, i) => { const k = 'menu-' + i, recipes = recipe('Midi', m.midi.trim()) + recipe('Soir', m.soir.trim()), open = openSet.has(k); return `<li class="px-3 py-2 sm:px-4 ${i === ti ? 'bg-indigo-500/[0.08]' : ''}" data-keep="${k}" ${i === ti ? 'aria-current="date"' : ''}><div class="grid grid-cols-[2.75rem_minmax(0,1fr)_2.25rem] items-center gap-3">
        <span class="grid h-12 place-content-center rounded-xl text-center ${i === ti ? 'bg-indigo-500 text-on' : 'bg-slate-900/[0.05] dark:bg-white/[0.06]'}"><span class="block text-xs font-semibold leading-none ${i === ti ? '' : 'muted'}">${DAYS[i].slice(0, 3)}.</span><b class="mt-1 block text-base font-extrabold leading-none tabular-nums">${addDays(mon, i).getDate()}</b></span>
        <div class="grid min-w-0 gap-x-2 sm:grid-cols-2">${dish(i, 'midi', 'sun', 'text-amber-500 dark:text-amber-400', 'Midi', m.midi)}${dish(i, 'soir', 'moon', 'text-indigo-500 dark:text-indigo-300', 'Soir', m.soir)}</div>
        ${recipes ? `<button type="button" class="icon-btn h-11" data-life-open="${k}" aria-expanded="${open}" title="Recettes du jour" aria-label="Recettes, ${DAYS[i].toLowerCase()}">${ic(open ? 'chevron-up' : 'chevron-down')}</button>` : ''}</div>${recipes && open ? `<div class="space-y-3 py-2 sm:pl-14">${recipes}</div>` : ''}</li>`; };
    return `<div class="grid items-start gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <section class="card min-w-0 p-4 sm:p-5">${panelHead('utensils', 'orange', 'Menus de la semaine', 'Touche un plat pour le changer, la flèche pour les recettes', l.meals.some(m => m.midi || m.soir) ? `<button type="button" class="btn btn-ghost shrink-0 px-2.5 py-1.5 text-xs" data-life-clear="meals" aria-label="Vider les menus">${ic('eraser', 'h-3.5 w-3.5')}<span class="hidden sm:inline">Vider</span></button>` : '')}
        <ul class="groupe -mx-4 border-y border-slate-200/70 sm:-mx-5 dark:border-white/[0.06]">${l.meals.map(mealRow).join('')}</ul>
        ${dishes.length ? `<div class="mt-4"><button type="button" class="btn btn-soft min-h-[48px] w-full" data-life-shop="menus">${ic('list-plus')}Ajouter les ingrédients aux courses</button></div>
        <details class="mt-3" ${keep('dishes')}><summary class="flex min-h-[40px] cursor-pointer select-none items-center gap-2 text-xs font-semibold muted">${ic('carrot', 'h-3.5 w-3.5')}Ingrédients des plats (${dishes.filter(ingOf).length}/${dishes.length} renseignés)${ic('chevron-down', 'chev h-3.5 w-3.5 transition')}</summary>
          <div class="mt-2 space-y-1.5">${dishes.map(d => `<label class="grid items-center gap-1 sm:grid-cols-[minmax(8rem,12rem)_1fr]"><span class="truncate text-sm font-medium" title="${esc(d)}">${esc(d)}</span><input class="input py-1.5 text-sm" data-life-dish="${esc(d)}" value="${esc((dishOf(d) || {}).ing || '')}" placeholder="${esc(ingOf(d) || 'Ingrédients séparés par des virgules')}" aria-label="Ingrédients : ${esc(d)}" /></label>`).join('')}</div>
          <p class="mt-2 text-xs muted">Gardés d’une semaine sur l’autre : un plat qui revient garde ses ingrédients.</p></details>` : ''}
      </section>
      <section class="card min-w-0 p-4 sm:p-5">${panelHead('chef-hat', 'amber', 'Idées de repas', 'Pour remplir les menus sans se creuser la tête')}
        ${checklist('mealIdeas', l.mealIdeas, { ph: 'Ajouter une idée de repas…', doneLabel: 'Testées' })}${suggest('mealIdeas', MEALS)}</section></div>`;
  }
  function viewForme() {
    const tab = FORME_TABS[ui.forme] ? ui.forme : 'jour';
    return `<div class="choix max-w-2xl" role="group" aria-label="Partie affichée">${Object.entries(FORME_TABS).map(([k, l]) => `<button type="button" class="${k === tab ? 'on' : ''}" data-action="forme" data-value="${k}" aria-pressed="${k === tab}">${l}</button>`).join('')}</div>
    ${tab === 'menus' ? formeMenus() : tab === 'poids' ? `<div class="max-w-2xl">${weightPanel()}</div>` : formeJour()}${footNote}`;
  }

  /* ---------- Courses ---------- */
  /* Rayon d'un article, d'après les mots de son nom ; le premier qui correspond gagne */
  const RAYONS = [
    ['Surgelés', /surgel|\bglaces?\b(?! a l.eau)|sorbet|\bfrites?\b/],
    ['Animaux', /litiere|croquette|\bpatees?\b|\bchats?\b|\bchiens?\b/],
    ['Pharmacie', /doliprane|paracetamol|ibuprofene|pansement|medicament|ordonnance|vitamine|pharmacie|serum phy|thermometre|creatine|\bwhey\b|omega|magnesium|\bzinc\b|ashwagandha|collagene|complement/],
    ['Maison et hygiène', /lessive|papier|essuie|sopalin|eponge|savon|gel douche|shampo|dentifrice|brosse|coton\b|deodorant|rasoir|mouchoir|poubelle|nettoyant|javel|vaisselle|\bpiles?\b|ampoule|alumin|film alim|adoucissant|\bcouches?\b|lingette|serviette/],
    ['Bricolage et jardin', /\bvis\b|\bclous\b|\bcolle\b|peinture|pinceau|terreau|\bsemis\b|a semer|engrais|scotch|rallonge|multiprise|charbon/],
    ['Boissons', /\b(eaux?|jus|sirops?|sodas?|coca|bieres?|vins?|cidre|thes?|cafes?|tisanes?|limonade|lait d.amande|lait d.avoine)\b/],
    ['Goûter et apéro', /pate a tartiner|chocolat|biscuit|\bgateaux?\b|\bchips\b|bonbon|confiture|\bmiel\b|cereale|muesli|granola|flocon|compote|cacahu|\bnoix\b(?! de (coco|st|saint))|noisette|\bamandes?\b|pop.?corn|bretzel|apero/],
    ['Frais', /\blait\b(?! de coco)|yaourt|fromage|beurre(?! de cac)|creme|oeuf|œuf|feta|mozza|parmesan|gruyere|emmental|comte\b|skyr|ricotta|chevre|tofu|pate (brisee|feuilletee|a )|houmous|petits? suisse/],
    ['Viande et poisson', /poulet|dinde|boeuf|bœuf|\bporc\b|\bveau\b|agneau|jambon|lardon|sauciss|steak|hache\b|merguez|bacon|canard|viande|saumon|poisson|cabillaud|colin\b|crevette|truite|\bmoules\b/],
    ['Pain', /\bpains?\b|baguette|brioche|croissant|\bburgers?\b|tortilla|\bwraps?\b|\bpitas?\b|\bnaans?\b|biscotte/],
    ['Épicerie', /lait de coco|sauce|concentre|coulis|conserve|boites?\b|\bpates?\b|spaghetti|\briz\b|quinoa|semoule|couscous|boulgour|lentille|pois chiche|haricots? (rouge|blanc)|farine|sucre|\bsel\b|poivre\b|huile|vinaigre|moutarde|mayo|ketchup|epice|curry|cumin|paprika|bouillon|avoine|\bthon\b|sardine|\bmais\b|olives?\b|levure/],
    ['Fruits et légumes', /pomme|poire|banane|orange|citron|clementine|mandarine|fraise|framboise|myrtille|cerise|raisin|\bpeches?\b|abricot|melon|kiwi|mangue|ananas|avocat|tomate|salade|laitue|roquette|mache\b|carotte|oignon|echalote|\bails?\b|poireau|navet|betterave|brocoli|choux?\b|courgette|aubergine|poivron|concombre|radis|epinard|champignon|patate|courge|potiron|potimarron|butternut|celeri|fenouil|endive|haricot|petits? pois|persil|basilic|coriandre|menthe|gingembre|crudite|fruit|legume/],
  ];
  const RAYON_ORDER = ['Fruits et légumes', 'Viande et poisson', 'Frais', 'Pain', 'Épicerie', 'Goûter et apéro', 'Surgelés', 'Boissons', 'Maison et hygiène', 'Pharmacie', 'Animaux', 'Bricolage et jardin', 'Autres'];
  const RAYON_ICON = { 'Fruits et légumes': '🥕', 'Viande et poisson': '🥩', Frais: '🧀', Pain: '🥖', 'Épicerie': '🍝', 'Goûter et apéro': '🍪', 'Surgelés': '🧊', Boissons: '🥤', 'Maison et hygiène': '🧽', Pharmacie: '💊', Animaux: '🐾', 'Bricolage et jardin': '🔨', Autres: '📦' };
  /* Catalogue : « image nom » séparés par des virgules ; sans image, la tuile montre la première lettre */
  const CATALOGUE = {
    'Fruits et légumes': '🍎 Pommes,🍐 Poires,🍌 Bananes,🍊 Oranges,🍊 Clémentines,🍋 Citrons,🍋 Citrons verts,🥝 Kiwis,🍇 Raisin,🍓 Fraises,🍓 Framboises,🫐 Myrtilles,🍒 Cerises,🍑 Pêches,🍑 Abricots,🍈 Melon,🍉 Pastèque,🍍 Ananas,🥭 Mangue,🥑 Avocat,🍅 Tomates,🍅 Tomates cerises,🥬 Salade,🥬 Roquette,🥒 Concombre,🥕 Carottes,🥔 Pommes de terre,🍠 Patates douces,🧅 Oignons,🧅 Oignons rouges,🧅 Échalotes,🧄 Ail,🫑 Poivrons,🥒 Courgettes,🍆 Aubergines,🥦 Brocolis,🥦 Chou-fleur,🥬 Chou,🍃 Épinards,🍄 Champignons,🥬 Poireaux,🌱 Haricots verts,🌱 Petits pois,🎃 Courge,🎃 Potimarron,🥬 Endives,🥬 Céleri,Radis,Betteraves,Navets,🌿 Fenouil,🌿 Persil,🌿 Basilic,🌿 Coriandre,🌿 Menthe,Gingembre,🌶️ Piment',
    'Viande et poisson': '🍗 Poulet,🍗 Blancs de poulet,🍗 Cuisses de poulet,🦃 Escalopes de dinde,🥩 Steaks hachés,🥩 Viande hachée,🥩 Bœuf,🥩 Porc,🥩 Veau,🍖 Agneau,🍖 Rôti,🥓 Lardons,🥓 Bacon,🍖 Jambon blanc,🍖 Jambon cru,🌭 Saucisses,🌭 Merguez,🌭 Chorizo,🌭 Saucisson,🍗 Nuggets,🍢 Brochettes,🦆 Canard,🐟 Saumon,🐟 Saumon fumé,🐟 Cabillaud,🐟 Truite,🐟 Poisson,🦐 Crevettes,🦪 Moules,🍣 Surimi',
    Frais: '🥛 Lait,🥚 Œufs,🧈 Beurre,🥣 Yaourts,🥣 Fromage blanc,🥣 Skyr,🥣 Petits suisses,🥛 Crème fraîche,🥛 Crème liquide,🧀 Fromage,🧀 Fromage râpé,🧀 Mozzarella,🧀 Feta,🧀 Parmesan,🧀 Comté,🧀 Emmental,🧀 Camembert,🧀 Chèvre,🧀 Ricotta,🧀 Mascarpone,🧀 Raclette,Tofu,🥧 Pâte brisée,🥧 Pâte feuilletée,🍕 Pâte à pizza,🥙 Houmous,🥗 Taboulé,🍝 Pâtes fraîches,🥟 Ravioles,🍮 Crème dessert',
    Pain: '🥖 Baguette,🍞 Pain,🍞 Pain complet,🍞 Pain de mie,🥐 Croissants,🥐 Pains au chocolat,🍞 Brioche,🍔 Pains burger,🌭 Pains hot-dog,🌯 Wraps,🌮 Tortillas,🥙 Pains pita,🫓 Naans,🥯 Bagels,🍞 Biscottes,🥞 Crêpes,🥞 Pancakes',
    'Épicerie': '🍝 Pâtes,🍝 Spaghetti,🍝 Lasagnes,🍜 Nouilles,🍚 Riz,🌾 Semoule,🌾 Quinoa,🌾 Boulgour,🫘 Lentilles,🫘 Pois chiches,🫘 Haricots rouges,🫘 Haricots blancs,🌽 Maïs,🥫 Tomates concassées,🥫 Sauce tomate,🥫 Concentré de tomate,🐟 Thon,🐟 Sardines,🥥 Lait de coco,🫒 Olives,🥒 Cornichons,🫒 Huile d’olive,🌻 Huile de tournesol,🍶 Vinaigre,🌭 Moutarde,🍅 Ketchup,🥚 Mayonnaise,🍶 Sauce soja,🌿 Pesto,🧂 Sel,🌶️ Poivre,🌶️ Épices,🍛 Curry,🌶️ Paprika,🌿 Herbes de Provence,🍲 Bouillon cube,🍲 Soupe,🌾 Farine,🍚 Sucre,🧁 Sucre vanillé,🧁 Levure,🥔 Purée,🍞 Chapelure,🌽 Maïzena',
    'Goûter et apéro': '🍫 Chocolat,🍫 Chocolat pâtissier,🍪 Biscuits,🍰 Gâteau,🍬 Bonbons,🍯 Miel,🍓 Confiture,🌰 Pâte à tartiner,🥜 Beurre de cacahuète,🥣 Céréales,🥣 Flocons d’avoine,🥣 Muesli,🍎 Compotes,🍫 Barres de céréales,🥔 Chips,🥜 Cacahuètes,🌰 Noix,🌰 Noix de cajou,🌰 Noisettes,🌰 Amandes,🍿 Pop-corn,🥨 Bretzels,🥨 Gâteaux apéro',
    'Surgelés': '🍟 Frites,🍕 Pizza,🍨 Glace,🍧 Sorbet,🥦 Légumes surgelés,🍃 Épinards surgelés,🌱 Petits pois surgelés,🍓 Fruits rouges surgelés,🐟 Poisson pané,🍲 Plat surgelé',
    Boissons: '💧 Eau,💧 Eau gazeuse,🧃 Jus d’orange,🧃 Jus de pomme,🥤 Coca,🥤 Soda,🥤 Limonade,🥤 Thé glacé,🍹 Sirop,☕ Café,☕ Dosettes de café,🍵 Thé,🍵 Tisane,🍫 Chocolat en poudre,🥛 Lait d’amande,🥛 Lait d’avoine,🍺 Bière,🍷 Vin rouge,🥂 Vin blanc,🍾 Champagne,🍎 Cidre,🧊 Glaçons',
    'Maison et hygiène': '🧻 Papier toilette,🧻 Essuie-tout,🤧 Mouchoirs,🧺 Lessive,🧺 Adoucissant,🧽 Éponges,🧴 Liquide vaisselle,🧼 Pastilles lave-vaisselle,🗑️ Sacs poubelle,🧹 Nettoyant,🚽 Gel WC,🧴 Javel,🪟 Produit vitres,📜 Papier cuisson,📜 Papier aluminium,📜 Film alimentaire,💡 Ampoules,🔋 Piles,🕯️ Bougies,🧼 Savon,🧴 Gel douche,🧴 Shampoing,🧴 Après-shampoing,🪥 Brosse à dents,🪥 Dentifrice,🧴 Déodorant,🪒 Rasoirs,🧴 Crème hydratante,☀️ Crème solaire,☁️ Coton,🌸 Protections hygiéniques,👶 Couches,👶 Lingettes',
    Pharmacie: '💊 Doliprane,💊 Ibuprofène,💊 Ordonnance,💊 Vitamines,💊 Magnésium,🩹 Pansements,🧴 Désinfectant,🧴 Gel hydroalcoolique,💧 Sérum physiologique,🤧 Spray nasal,🍯 Pastilles pour la gorge,🌡️ Thermomètre,😷 Masques,🦟 Anti-moustiques',
    Animaux: '🐱 Croquettes chat,🐶 Croquettes chien,🥫 Pâtée,🐱 Litière,🦴 Friandises pour chien',
    'Bricolage et jardin': '🔩 Vis,🔨 Clous,🔩 Chevilles,🎨 Peinture,🖌️ Pinceau,🧴 Colle,📏 Scotch,🔌 Multiprise,🪴 Terreau,🌱 Graines à semer,🌱 Engrais,💐 Fleurs,🔥 Charbon de bois,🔥 Allume-feu,📦 Cartons',
  };
  /* Images pour les articles hors catalogue */
  const ICON_MORE = '🍗 poulet,🦃 dinde,🥩 viande,🥩 steak,🍖 jambon,🌭 saucisse,🐟 poisson,🐟 colin,🥛 crème,🥣 yaourt,🥫 sauce,🥫 conserve,🥫 boîte,🍝 pâte,🍪 biscuit,🍰 gâteau,🧃 jus,🧻 papier,🪥 brosse,🥕 légume,🍎 fruit,🥪 sandwich,🍱 plat,🥗 crudité,🥟 ravioli,🍷 vin,🫒 huile,🥬 laitue,🥬 mâche,🎃 potiron,🎃 butternut,🍑 nectarine,🍑 prune,🍊 mandarine,🧀 gruyère,🧀 reblochon,🧀 roquefort,🌿 thym,🌿 laurier,🌿 ciboulette,🌾 couscous,🍚 risotto,🌶️ cumin,🌶️ harissa,🥞 sirop érable,🎁 cadeau,💐 bouquet,📚 livre,👕 vêtement,🧦 chaussette,🐱 chat,🐶 chien,💊 médicament,💊 paracétamol,🍫 nutella,🥤 cola,☕ capsule café';
  const STOP = new Set('de d du des la le les l a au aux en et un une pour'.split(' '));
  /* « Oignon » et « oignons » sont le même article */
  const artKey = t => norm(t).replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(w => w && !STOP.has(w)).map(w => (w.length > 3 ? w.replace(/[sx]$/, '') : w)).join(' ') || norm(t).trim();
  const catList = txt_ => txt_.split(',').map(x => { const m = /^([^\p{L}]+) (.+)$/u.exec(x); return m ? { e: m[1], t: m[2] } : { e: '', t: x }; });
  const CAT = Object.fromEntries(Object.entries(CATALOGUE).map(([r, x]) => [r, catList(x).map(y => ({ ...y, r, key: artKey(y.t) }))]));
  const CAT_ALL = Object.values(CAT).flat(), CAT_BY = new Map(CAT_ALL.map(x => [x.key, x]));
  const LOOK = [...CAT_ALL, ...catList(ICON_MORE).map(x => ({ ...x, key: artKey(x.t) }))].map(x => ({ ...x, w: x.key.split(' ') }));
  /* L'article connu qui ressemble le plus : le même, sinon celui dont tous les mots y sont (le plus de mots, puis le premier cité) */
  const knownMemo = new Map();
  function known(t) {
    const key = artKey(t);
    if (!knownMemo.has(key)) {
      const w = key.split(' '); let best = CAT_BY.get(key) || null;
      if (!best) for (const x of LOOK) if (x.e && x.w.every(y => w.includes(y)) && (!best || x.w.length > best.w.length || (x.w.length === best.w.length && w.indexOf(x.w[0]) < w.indexOf(best.w[0])))) best = x;
      if (knownMemo.size > 800) knownMemo.clear();
      knownMemo.set(key, best);
    }
    return knownMemo.get(key);
  }
  const rayonOf = t => { const same = CAT_BY.get(artKey(t)); if (same) return same.r; const n = norm(t).replace(/[’']/g, ' '), r = RAYONS.find(x => x[1].test(n)); return r ? r[0] : (known(t) || {}).r || 'Autres'; };
  const rayonDe = i => (RAYON_ORDER.includes(i.r) ? i.r : rayonOf(i.t));
  /* Ordre des rayons : celui que Théo a réglé, complété par les rayons qui n'y sont pas */
  const rayons = () => { const own = state.life.courses.order.split('|').filter((r, i, a) => RAYON_ORDER.includes(r) && a.indexOf(r) === i); return [...own, ...RAYON_ORDER.filter(r => !own.includes(r))]; };

  /* « 2 L de lait », « lait 2 L », « Lait (2 L) » : le nom d'un côté, la quantité de l'autre */
  const Q_NUM = '\\d+(?:[.,]\\d+)?', Q_UNIT = 'kg|g|l|litres?|cl|ml|dl|paquets?|bo[iî]tes?|bouteilles?|packs?|tranches?|sachets?|pots?|tubes?|rouleaux?|barquettes?|briques?|bottes?|gousses?|bocal|bocaux|lots?|plaquettes?|pi[eè]ces?|canettes?|parts?|t[eê]tes?|bouquets?|douzaines?|cubes?|doses?';
  const Q_LEAD = new RegExp(`^(${Q_NUM} ?(?:${Q_UNIT})(?!\\p{L})|[1-9]\\d?(?:/\\d)?) ?x? +(?:de |d['’])?(.{3,})$`, 'iu'), Q_TRAIL = new RegExp(`^(.{2,}?) +(?:x ?)?(${Q_NUM} ?(?:${Q_UNIT})|[1-9]\\d?)$`, 'iu');
  function parseArticle(text) {
    let t = S(text).replace(/\s+/g, ' ').trim(), q = '', m;
    if ((m = /^(.+?)\s*\(([^()]{1,60})\)$/.exec(t))) { t = m[1]; q = m[2].trim(); }
    else if ((m = Q_LEAD.exec(t))) { q = m[1]; t = m[2]; }
    else if ((m = Q_TRAIL.exec(t)) && !/ (de|à|a)$/i.test(m[1])) { t = m[1]; q = m[2]; }
    return { t: cap(t.trim()), q };
  }
  const splitArticles = text => String(text ?? '').split(/[;\n]+|,(?!\d)|(?<!\d),/).map(x => x.trim()).filter(Boolean);
  const artText = (t, q) => (q ? `${t} (${q})` : t);
  /* Deux quantités du même article : « 2 » et « 3 » font « 5 », « 200 g » et « 1 » font « 200 g + 1 » */
  function addQty(a, b) {
    if (!a || !b) return a || b;
    const cut = x => /^(\d+(?:[.,]\d+)?) ?(\D*)$/.exec(x.trim()), x = cut(a), y = cut(b);
    return x && y && x[2].toLowerCase() === y[2].toLowerCase() ? `${nf2.format(num(x[1]) + num(y[1]))}${x[2] ? ' ' + x[2] : ''}` : `${a} + ${b}`.slice(0, 60);
  }
  const nf2 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2, useGrouping: false });

  /* Ce qui est affiché : la liste, la recherche, le rayon ouvert du catalogue (propre à l'appareil, jamais enregistré) */
  const shop = { list: '', q: '', open: '', all: false };
  const listOf = i => (state.life.lists.some(x => x.id === i.l) ? i.l : ''); // liste supprimée ailleurs : retour dans « Courses »
  const curList = () => (state.life.lists.some(x => x.id === shop.list) ? shop.list : '');
  const listName = id => (state.life.lists.find(x => x.id === id) || { name: 'Courses' }).name || 'Liste sans nom';
  const inList = id => state.life.shopping.filter(i => listOf(i) === id);
  const recents = id => inList(id).filter(i => i.done).reverse().sort((a, b) => (b.d || '').localeCompare(a.d || ''));
  const newArt = (t, q, l) => ({ id: uid(), t: t.slice(0, 120), d: '', done: false, q: q.slice(0, 60), n: '', r: '', l, u: false, k: 0 });
  const back = i => { if (i.d === fmt(today())) i.k = Math.max(0, (i.k || 0) - 1); i.done = false; i.d = ''; };
  function buy(i) {
    i.done = true; i.d = fmt(today()); i.u = false; i.k = (i.k || 0) + 1;
    recents(listOf(i)).slice(60).forEach(x => { state.life.shopping.splice(state.life.shopping.indexOf(x), 1); });
  }
  /* Retiré de la liste sans l'avoir acheté : gardé dans « Récemment achetés » s'il l'a déjà été */
  function drop(i) { if (i.k) { i.done = true; i.d = ''; i.u = false; } else state.life.shopping.splice(state.life.shopping.indexOf(i), 1); }
  /* Ajoute un article, ou remet celui qui existe déjà ; renvoie ce qui s'est passé : 'new', 'back' ou 'same' */
  function addArticle(text, list = '') {
    const { t, q } = parseArticle(text), key = artKey(t); if (!t) return '';
    const same = inList(list).filter(i => artKey(i.t) === key), i = same.find(x => !x.done) || same[0];
    if (!i) { state.life.shopping.push(newArt(t, q, list)); return 'new'; }
    if (q) i.q = q;
    if (!i.done) return 'same';
    back(i); return 'back';
  }
  const addArticles = (text, list = '') => splitArticles(text).map(t => addArticle(t, list));
  /* Case « Ajouter » : un article du catalogue, ou un article connu suivi d'une précision (« lait demi-écrémé », pas « rendre le pain à Paul ») */
  function isArticle(text) {
    const { t } = parseArticle(text), key = artKey(t), w = key.split(' '); if (!t) return false;
    if (CAT_BY.has(key) || LOOK.some(x => x.key === key)) return true;
    const k = known(t); return !!k && CAT_BY.has(k.key) && w.length <= 3 && k.w.includes(w[0]);
  }
  /* « lait, pain, piles » : au moins la moitié des morceaux sont des articles (le seul, s'il n'y en a qu'un) */
  const shoppingLine = text => { const p = splitArticles(text), k = p.filter(isArticle).length; return p.length > 0 && (p.length === 1 ? k === 1 : k * 2 >= p.length); };

  /* Tuiles */
  const artIcon = t => { const k = known(t); return k && k.e ? `<span class="art-i" aria-hidden="true">${k.e}</span>` : `<span class="art-i lettre" aria-hidden="true">${esc(cap(t.trim()).slice(0, 1) || '?')}</span>`; };
  const tuile = ({ t, sub = '', mark = '', cls = '', act, v, q = '', label }) => `<button type="button" class="art ${cls}" data-course="${act}" data-v="${esc(v)}" ${q ? `data-q="${esc(q)}"` : ''} aria-label="${esc([t, sub, mark === '✓' ? '' : mark, label].filter(Boolean).join(', '))}">${mark ? `<span class="art-u">${mark}</span>` : ''}${artIcon(t)}<b>${esc(t)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</button>`;
  const artTile = i => tuile({ t: i.t.trim() || 'Sans nom', sub: [i.q, i.n].filter(Boolean).join(' · '), mark: i.u && !i.done ? 'Urgent' : '', cls: i.done ? 'pris' : '', act: 'tap', v: i.id, label: editing.has('courses') ? 'modifier' : i.done ? 'remettre dans la liste' : 'marquer comme acheté' });
  const catTile = (t, on, q = '') => tuile({ t, sub: q, mark: on && !q ? '✓' : '', cls: on ? '' : 'libre', act: 'add', v: t, q, label: on ? (q ? 'changer la quantité' : 'retirer de la liste') : 'ajouter à la liste' });

  function viewCourses() {
    const cur = curList();
    return `<div class="mx-auto max-w-5xl">
      <div class="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Listes">${[{ id: '', name: 'Courses', icon: '🛒' }, ...state.life.lists].map(x => { const n = inList(x.id).filter(i => !i.done).length; return `<button type="button" class="fchip ${x.id === cur ? 'on' : ''}" data-course="list" data-v="${esc(x.id)}" aria-pressed="${x.id === cur}"><span aria-hidden="true">${esc(x.icon || '📝')}</span>${esc(x.name || 'Liste sans nom')}${n ? `<span class="tabular-nums opacity-70">${n}</span>` : ''}</button>`; }).join('')}<button type="button" class="fchip" data-course="list-new">${ic('plus', 'h-3.5 w-3.5')}Nouvelle liste</button></div>
      <div class="card mb-3 flex items-center gap-2.5 pl-4 pr-2">${ic('plus', 'h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-300')}<input id="course-q" class="bare min-h-[54px] !text-base" value="${esc(shop.q)}" placeholder="Ajouter un article…" aria-label="Ajouter un article" autocomplete="off" maxlength="300" enterkeyhint="done" /></div>
      <div id="course-body">${shop.q.trim() ? coursesFound() : coursesBody()}</div>
    </div>`;
  }
  /* Ce qui est à acheter, rayon par rayon, les urgents d'abord */
  const rayonGroups = list => { const todo = inList(list).filter(i => !i.done); return rayons().map(r => [r, todo.filter(i => rayonDe(i) === r).sort((a, b) => b.u - a.u)]).filter(g => g[1].length); };
  const rayonTitle = (r, n) => `<h2 class="titre-g"><span aria-hidden="true">${RAYON_ICON[r]}</span>${r}<small>${n}</small></h2>`;
  function coursesBody() {
    const cur = curList(), todo = inList(cur).filter(i => !i.done), done = recents(cur), T = fmt(today()), got = done.filter(i => i.d === T).length, n = todo.length + got;
    const edit = editing.has('courses'), more = cur ? 0 : shoppingFromMenus().add.length, shown = shop.all ? done : done.slice(0, 18);
    const tool = (act, icon, label) => `<button type="button" class="icon-btn" data-course="${act}" title="${label}" aria-label="${label}">${ic(icon, 'h-[18px] w-[18px]')}</button>`;
    return `${more ? `<button type="button" class="btn btn-soft mb-3 min-h-[48px] w-full" data-life-shop="menus">${ic('list-plus')}Ajouter ${more > 1 ? `les ${more} ingrédients` : 'l’ingrédient'} des menus</button>` : ''}
      <div class="mb-1 flex items-center gap-1 pl-1">${n ? `<span class="mr-2 shrink-0 text-sm font-semibold">${got} sur ${n}<span class="hidden sm:inline"> dans le panier</span></span>${bar(got / n, 'bg-emerald-500')}` : '<span class="flex-1"></span>'}
        ${tool('order', 'arrow-down-up', 'Ordre des rayons')}${todo.length ? tool('share', 'share-2', 'Envoyer la liste') : ''}${cur ? tool('list-edit', 'settings-2', 'Modifier cette liste') : ''}${todo.length || done.length ? `<button type="button" class="btn ${edit ? 'btn-soft' : 'btn-ghost'} shrink-0 px-2 text-xs" data-life-edit="courses">${edit ? 'Terminé' : 'Modifier'}</button>` : ''}</div>
      ${todo.length || done.length ? `<p class="mb-5 px-1 text-xs muted">${edit ? 'Touche un article pour changer sa quantité, sa note ou son rayon.' : 'Un appui : c’est pris. Un appui long : modifier.'}</p>` : ''}
      ${rayonGroups(cur).map(([r, a]) => `<section class="mb-6">${rayonTitle(r, a.length)}<div class="arts">${a.map(artTile).join('')}</div></section>`).join('') || smallEmpty('shopping-cart', got ? 'Tout est dans le panier' : 'Rien à acheter', cur ? 'Écris un article ci-dessus, ou pioche dans le catalogue.' : 'Écris un article ci-dessus, pioche dans le catalogue, ou pars des menus de la semaine.')}
      ${done.length ? `<section class="mt-8"><div class="mb-2 flex items-baseline justify-between gap-3"><h2 class="titre-g !mb-0">Récemment achetés<small>${done.length}</small></h2><button type="button" class="btn btn-ghost shrink-0 px-2 text-xs" data-course="clear">Tout effacer</button></div><div class="arts">${shown.map(artTile).join('')}</div>${done.length > shown.length ? `<button type="button" class="btn btn-soft mt-2 w-full" data-course="more">Voir les ${done.length - shown.length} autres</button>` : ''}</section>` : ''}
      ${catalogue(new Set(todo.map(i => artKey(i.t))))}`;
  }
  const catalogue = on => `<section class="mt-8"><h2 class="titre-g">Catalogue</h2><div class="grid gap-2 sm:grid-cols-2">${rayons().filter(r => CAT[r]).map(r => { const open = shop.open === r; return `<div class="card overflow-hidden ${open ? 'sm:col-span-2' : ''}"><button type="button" class="ligne w-full pr-4 text-left hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.03]" data-course="cat" data-v="${r}" aria-expanded="${open}"><span class="text-xl" aria-hidden="true">${RAYON_ICON[r]}</span><span class="min-w-0 flex-1 text-[15px] font-semibold">${r}</span><span class="text-[13px] font-semibold tabular-nums muted">${CAT[r].length}</span>${ic('chevron-down', `h-4 w-4 transition ${open ? 'rotate-180' : ''}`)}</button>${open ? `<div class="arts p-3 pt-1">${CAT[r].map(x => catTile(x.t, on.has(x.key))).join('')}</div>` : ''}</div>`; }).join('')}</div></section>`;
  /* Pendant la saisie : ce qui a été tapé, puis les articles connus qui y ressemblent (les plus achetés d'abord) */
  function shopSearch(text) {
    const cur = curList(), all = splitArticles(text), last = parseArticle(all[all.length - 1] || ''), k = norm(last.t).trim(), typed = artKey(last.t);
    const mine = inList(cur), on = new Set(mine.filter(i => !i.done).map(i => artKey(i.t))), seen_ = new Map();
    [...mine.map(i => ({ t: i.t, k: i.k || 0.5 })), ...CAT_ALL.map(x => ({ t: x.t, k: 0 }))].forEach(x => { const key = artKey(x.t), o = seen_.get(key); if (!o) seen_.set(key, x); else o.k = Math.max(o.k, x.k); });
    const rank = t => { const n = norm(t); return n.startsWith(k) ? 0 : n.split(/[^a-z0-9œ]+/).some(w => w.startsWith(k)) ? 1 : k.length > 2 && n.includes(k) ? 2 : 9; };
    const found = !k || all.length > 1 ? [] : [...seen_.entries()].map(([key, x]) => ({ t: x.t, n: x.k, r: key === typed ? -1 : rank(x.t), on: on.has(key) })).filter(x => x.r < 9).sort((a, b) => a.r - b.r || b.n - a.n || a.t.localeCompare(b.t, 'fr')).slice(0, 15);
    return { all, q: last.q, t: last.t, found, exact: found.some(x => x.r === -1) };
  }
  function coursesFound() {
    const r = shopSearch(shop.q);
    if (r.all.length > 1) return `<button type="button" class="btn btn-primary min-h-[48px] w-full" data-course="typed">${ic('plus')}Ajouter ces ${r.all.length} articles</button><p class="mt-3 px-1 text-sm muted">${r.all.map(x => { const a = parseArticle(x); return esc(artText(a.t, a.q)); }).join(', ')}</p>`;
    return `<div class="mb-2 flex items-center justify-between gap-3 px-1"><p class="text-xs muted">Appuie sur un article pour l’ajouter.</p><button type="button" class="btn btn-ghost shrink-0 px-2 text-xs" data-course="clear-q">Fermer</button></div>
      <div class="arts">${r.t && !r.exact ? catTile(r.t, false, r.q) : ''}${r.found.map(x => catTile(x.t, x.on, r.q)).join('')}</div>`;
  }
  /* La liste en texte, pour l'envoyer par message */
  const listText = (list = curList()) => [`🛒 ${listName(list)}`, ...rayonGroups(list).map(([r, a]) => `${RAYON_ICON[r]} ${r}\n${a.map(i => `• ${artText(i.t, i.q)}${i.n ? ` : ${i.n}` : ''}${i.u ? ' (urgent)' : ''}`).join('\n')}`)].join('\n\n');
  async function shareList() {
    const text = listText();
    if (navigator.share) try { await navigator.share({ title: listName(curList()), text }); return; } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); toast('Liste copiée', 'Colle-la dans un message.'); } catch (e) { toast('Envoi impossible', 'Le navigateur refuse la copie.', null, 'danger'); }
  }

  /* Fenêtres : fiche d'un article, liste, ordre des rayons */
  function sheet(title, body, ctx = {}) {
    formCtx = { course: '', ...ctx };
    fEl('modal-root').innerHTML = `<div class="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="course-title">
      <div class="modal-backdrop absolute inset-0 bg-slate-950/60 backdrop-blur-sm" data-action="close-modal"></div>
      <div class="modal-panel relative max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-pop sm:rounded-3xl">
        <div class="flex items-center gap-3 px-5 pt-4"><h2 id="course-title" class="flex min-w-0 flex-1 items-center gap-3 text-lg font-bold">${title}</h2><button type="button" class="icon-btn -mr-2" data-action="close-modal" aria-label="Fermer">${ic('x', 'h-5 w-5')}</button></div>
        <div id="course-sheet" class="space-y-4 px-5 pb-5 pt-3">${body}</div>
      </div></div>`;
    icons();
  }
  function artForm(i) {
    const p = `shopping.${i.id}`, btn = (v, icon, label) => `<button type="button" class="btn btn-soft w-12 shrink-0 px-0" data-course="qty" data-v="${v}" aria-label="${label}">${ic(icon)}</button>`;
    const lists = state.life.lists.length ? field('Liste', sel(`${p}.l`, listOf(i), { '': 'Courses', ...Object.fromEntries(state.life.lists.map(x => [x.id, x.name || 'Liste sans nom'])) })) : '';
    return `${field('Article', inp(`${p}.t`, i.t, 'maxlength="120" data-life-r autocomplete="off"'))}
      <div><span class="label">Quantité</span><div class="flex gap-2">${btn(-1, 'minus', 'Moins')}${inp(`${p}.q`, i.q, 'id="course-qty" maxlength="60" placeholder="2, 500 g, 1 paquet…" data-life-r autocomplete="off" aria-label="Quantité"', 'input text-center')}${btn(1, 'plus', 'Plus')}</div></div>
      ${field('Note', inp(`${p}.n`, i.n, 'maxlength="300" placeholder="Marque, taille, seulement en promo…" data-life-r autocomplete="off"'))}
      <div class="grid gap-3 ${lists ? 'grid-cols-2' : ''}">${field('Rayon', sel(`${p}.r`, i.r || '', { '': `Automatique (${rayonOf(i.t)})`, ...Object.fromEntries(RAYON_ORDER.map(r => [r, r])) }))}${lists}</div>
      ${i.done ? '' : `<label class="flex cursor-pointer items-center justify-between gap-3 rounded-xl py-1"><span class="text-sm font-semibold">Urgent<span class="block text-xs font-normal muted">Passe en tête de son rayon</span></span><input type="checkbox" class="toggle" data-life="${p}.u" ${i.u ? 'checked' : ''} /></label>`}
      <div class="flex items-center justify-between gap-2"><button type="button" class="btn btn-ghost px-2.5 !text-red-600 dark:!text-red-400" data-course="del" data-v="${esc(i.id)}">${ic('trash-2')}Supprimer</button><button type="button" class="btn btn-primary" data-action="close-modal">${ic('check')}Terminé</button></div>`;
  }
  const artOf = id => state.life.shopping.find(x => x.id === id);
  function openArt(id) { const i = artOf(id); if (i) sheet(`${artIcon(i.t)}<span class="min-w-0 truncate">${esc(i.t)}</span>`, artForm(i), { course: id }); }
  /* « 2 » + 1 = « 3 », « 500 g » + 1 = « 550 g » ; en dessous de 1, plus de quantité */
  function stepQty(q, way) {
    const m = /^(\d+(?:[.,]\d+)?) ?(\D*)$/.exec(q.trim()); if (!m) return q.trim() ? q : way > 0 ? '2' : '';
    const by = /^(g|ml)$/i.test(m[2]) ? 50 : /^cl$/i.test(m[2]) ? 10 : 1, v = num(m[1]) + way * by;
    return v > 0 ? `${nf2.format(v)}${m[2] ? ' ' + m[2] : ''}` : '';
  }
  const LIST_ICONS = ['🛒', '💊', '🔨', '🧺', '🐾', '🎁', '🏠', '👶', '🌱', '🎉', '📝'];
  const LIST_TPL = [['💊', 'Pharmacie'], ['🔨', 'Bricolage'], ['🧺', 'Marché'], ['🐾', 'Animaux'], ['🎉', 'Fête']];
  function listForm(x) {
    const now = x ? x.icon : '🛒', have = new Set(state.life.lists.map(y => norm(y.name)));
    return `<form id="course-list" novalidate class="space-y-4">
      ${x ? '' : `<div class="flex flex-wrap gap-2">${LIST_TPL.filter(y => !have.has(norm(y[1]))).map(([e, n]) => `<button type="button" class="fchip" data-course="list-tpl" data-v="${n}" data-q="${e}"><span aria-hidden="true">${e}</span>${n}</button>`).join('')}</div>`}
      ${field('Nom', `<input id="course-list-name" class="input" maxlength="40" value="${esc(x ? x.name : '')}" placeholder="Nom de la liste" autocomplete="off" enterkeyhint="done" />`)}
      <div><span class="label">Image</span><div class="flex flex-wrap gap-1.5" role="group">${[...new Set([now, ...LIST_ICONS])].map(e => `<button type="button" class="qopt !px-2.5 text-lg ${e === now ? 'on' : ''}" data-course="list-icon" data-v="${esc(e)}" aria-pressed="${e === now}">${esc(e)}</button>`).join('')}</div></div>
      <div class="flex items-center justify-between gap-2">${x ? `<button type="button" class="btn btn-ghost px-2.5 !text-red-600 dark:!text-red-400" data-course="list-del" data-v="${esc(x.id)}">${ic('trash-2')}Supprimer</button>` : '<span></span>'}<button type="submit" class="btn btn-primary">${ic('check')}${x ? 'Enregistrer' : 'Créer'}</button></div></form>`;
  }
  const openList = x => sheet(x ? 'Modifier la liste' : 'Nouvelle liste', listForm(x), { list: x ? x.id : '', icon: x ? x.icon : '🛒' });
  function saveList(name, icon, id = '') {
    const x = state.life.lists.find(y => y.id === id), t = name.trim().slice(0, 40); if (!t) return false;
    if (x) Object.assign(x, { name: t, icon }); else { const y = { id: uid(), name: t, icon }; state.life.lists.push(y); shop.list = y.id; }
    return true;
  }
  const orderForm = () => `<p class="text-sm muted">Range les rayons dans l’ordre de ton magasin.</p><ul class="groupe">${rayons().map((r, i, a) => `<li class="flex min-h-[3rem] items-center gap-3"><span class="text-xl" aria-hidden="true">${RAYON_ICON[r]}</span><span class="min-w-0 flex-1 text-[15px] font-semibold">${r}</span>${[['up', 'arrow-up', 'Monter', i === 0], ['down', 'arrow-down', 'Descendre', i === a.length - 1]].map(([act, icon, label, off]) => `<button type="button" class="icon-btn disabled:opacity-25" data-course="${act}" data-v="${r}" aria-label="${label} : ${r}" ${off ? 'disabled' : ''}>${ic(icon)}</button>`).join('')}</li>`).join('')}</ul>
    <div class="flex items-center justify-between gap-2"><button type="button" class="btn btn-ghost px-2.5" data-course="order-reset">Ordre d’origine</button><button type="button" class="btn btn-primary" data-action="close-modal">${ic('check')}Terminé</button></div>`;
  function moveRayon(r, way) {
    const a = rayons(), i = a.indexOf(r), j = i + way; if (i < 0 || j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]]; state.life.courses.order = a.join('|');
  }
  /* Boutons de la page Courses */
  function onCourse(t) {
    const l = state.life, { course: act, v = '', q = '' } = t.dataset, cur = curList();
    const body = () => { const el = fEl('course-body'); if (el) { el.innerHTML = shop.q.trim() ? coursesFound() : coursesBody(); icons(); } };
    const typedDone = () => { shop.q = ''; refresh({ path: 'course-q' }); };
    if (act === 'tap') {
      const i = artOf(v); if (!i) return;
      if (editing.has('courses')) return openArt(v);
      if (i.done) back(i); else buy(i);
      refresh();
    } else if (act === 'add') {
      const i = inList(cur).find(x => !x.done && artKey(x.t) === artKey(v));
      if (!i) addArticle(artText(v, q), cur); else if (q) i.q = q; else drop(i);
      if (shop.q) typedDone(); else refresh();
    } else if (act === 'typed') { addArticles(shop.q, cur); typedDone(); }
    else if (act === 'clear-q') { shop.q = ''; refresh(); }
    else if (act === 'cat') { shop.open = shop.open === v ? '' : v; body(); }
    else if (act === 'more') { shop.all = true; body(); }
    else if (act === 'list') { shop.list = v; shop.q = ''; shop.all = false; refresh(); }
    else if (act === 'list-new') { openList(null); fEl('course-list-name').focus(); }
    else if (act === 'list-edit') openList(l.lists.find(x => x.id === cur) || null);
    else if (act === 'list-icon') { formCtx.icon = v; document.querySelectorAll('[data-course="list-icon"]').forEach(b => { const on = b === t; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }
    else if (act === 'list-tpl') { saveList(v, q); closeModal(); refresh(); }
    else if (act === 'list-del') {
      const x = l.lists.find(y => y.id === v), mine = inList(v), n = mine.filter(i => !i.done).length; if (!x) return;
      const go = () => {
        const lists = l.lists.slice(), before = l.shopping.slice();
        state.life.lists = l.lists.filter(y => y !== x); state.life.shopping = before.filter(i => !mine.includes(i)); shop.list = ''; closeModal(); refresh();
        toast('Liste supprimée', x.name, () => { state.life.lists = lists; state.life.shopping = before; shop.list = v; refresh(); }, 'danger');
      };
      if (n) askConfirm({ title: `Supprimer « ${esc(x.name)} » ?`, text: `${n} article${pl(n)} à acheter ${n > 1 ? 'seront supprimés' : 'sera supprimé'} avec la liste.`, ok: 'Supprimer', danger: true }).then(ok => { if (ok) go(); }); else go();
    } else if (act === 'order') sheet('Ordre des rayons', orderForm());
    else if (act === 'up' || act === 'down' || act === 'order-reset') { if (act === 'order-reset') l.courses.order = ''; else moveRayon(v, act === 'up' ? -1 : 1);
      fEl('course-sheet').innerHTML = orderForm(); icons(); refresh();
      const b = document.querySelector(`#course-sheet [data-course="${act}"]${v ? `[data-v="${CSS.escape(v)}"]` : ''}:not(:disabled)`); if (b) b.focus({ preventScroll: true });
    }
    else if (act === 'share') shareList();
    else if (act === 'qty') { const i = artOf(formCtx && formCtx.course), el = fEl('course-qty'); if (i && el) { i.q = el.value = stepQty(i.q, +v); refresh(); } }
    else if (act === 'del') {
      const k = l.shopping.findIndex(x => x.id === v); if (k < 0) return;
      const [i] = l.shopping.splice(k, 1); closeModal(); refresh();
      toast('Article retiré', i.t, () => { state.life.shopping.splice(Math.min(k, state.life.shopping.length), 0, i); refresh(); }, 'danger');
    } else if (act === 'clear') {
      const before = l.shopping.slice(), gone = recents(cur), n = gone.length;
      state.life.shopping = l.shopping.filter(i => !gone.includes(i)); shop.all = false; refresh();
      toast('Articles effacés', `${n} article${pl(n)} déjà acheté${pl(n)}.`, () => { state.life.shopping = before; refresh(); });
    }
  }
  /* Appui long (ou clic droit) sur un article : sa fiche. Le clic qui suit l'appui long est ignoré. */
  (function longPress() {
    let timer = null, held = false, down = false, at = null;
    const tileOf = e => (e.target.closest ? e.target.closest('[data-course="tap"]') : null), stop = () => { clearTimeout(timer); timer = null; };
    const open = id => { stop(); held = down; if (navigator.vibrate) navigator.vibrate(15); openArt(id); };
    document.addEventListener('pointerdown', e => {
      stop(); held = false; down = true; const t = tileOf(e); if (!t || e.button) return;
      at = [e.clientX, e.clientY]; timer = setTimeout(() => open(t.dataset.v), 480);
    }, true);
    document.addEventListener('pointermove', e => { if (timer && Math.hypot(e.clientX - at[0], e.clientY - at[1]) > 10) stop(); }, true);
    ['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, () => { stop(); down = false; if (held) setTimeout(() => { held = false; }, 350); }, true));
    document.addEventListener('contextmenu', e => { const t = tileOf(e); if (!t) return; e.preventDefault(); if (!held) open(t.dataset.v); });
    document.addEventListener('click', e => { if (held) { held = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    // toucher une proposition ne doit pas replier le clavier du téléphone
    document.addEventListener('mousedown', e => { if (document.activeElement && document.activeElement.id === 'course-q' && e.target.closest && e.target.closest('#course-body [data-course]')) e.preventDefault(); });
  })();

  /* ---------- Projets & voyages ---------- */
  /* Projet : la prochaine étape à cocher ; un clic ouvre toutes les étapes et les notes */
  function projectCard(p) {
    const pt = PTYPES[p.type], total = p.steps.length, done = p.steps.filter(s => s.done).length, finished = total > 0 && done === total;
    if (!editing.has(p.id)) {
      const next = p.steps.filter(s => !s.done).sort(byD)[0], late = overdue(p.steps), k = 'projet-' + p.id, open = openSet.has(k);
      const body = open ? recapBody({ notes: p.notes, steps: p.steps, path: `projects.${p.id}.steps`, sheets: sheetsFor(p.title), start: p.type === 'voyage' ? p.date : '' }) : '';
      return `<section class="card min-w-0 p-4 sm:p-5" data-keep="${k}">
        <div class="flex items-start gap-3">${iconTile(pt.icon, pt.tone)}
          <button type="button" class="min-w-0 flex-1 rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60" data-life-open="${k}" aria-expanded="${open}" title="${open ? 'Replier' : 'Ouvrir le projet'}"><span class="block text-lg font-bold leading-snug [overflow-wrap:anywhere]">${esc(p.title || 'Projet sans nom')}</span><span class="block text-[13px] leading-snug muted">${esc(pt.l)}${p.date && !finished ? ` · ${relD(p.date)}` : ''}</span></button>
          ${finished ? pillOf('ok', 'Terminé') : late ? pillOf('late', `${late} en retard`) : ''}</div>
        <div class="mt-4 flex items-center gap-3">${bar(total ? done / total : 0, finished ? 'bg-emerald-500' : 'bg-indigo-500')}<span class="shrink-0 text-[13px] font-semibold tabular-nums">${done} sur ${total}</span></div>
        ${open ? `<div class="mt-4 border-t border-slate-200/70 pt-4 dark:border-white/[0.06]">${body || '<p class="text-sm muted">Pas encore de notes ni d’étapes.</p>'}${recapEdit(p.id)}</div>` : next ? `<div class="mt-3 flex items-center gap-1 rounded-2xl bg-slate-900/[0.04] pl-4 dark:bg-white/[0.05]"><div class="min-w-0 flex-1 py-2.5"><p class="text-[13px] leading-snug muted">Prochaine étape${next.d ? ` · <span class="${REL_CLS[dueSt(next.d)] || ''}">${relD(next.d)}</span>` : ''}</p><p class="mt-0.5 text-[15px] font-semibold leading-snug [overflow-wrap:anywhere]">${esc(next.t)}</p></div>${rond(`projects.${p.id}.steps.${next.id}.done`, false)}</div>` : ''}
        <button type="button" class="-mb-2 mt-1 flex min-h-[44px] w-full items-center justify-center gap-1 text-sm font-bold text-indigo-600 dark:text-indigo-300" data-life-open="${k}" aria-expanded="${open}">${open ? `Replier${ic('chevron-up')}` : `Étapes et notes${ic('chevron-down')}`}</button>
      </section>`;
    }
    const contracts = p.type === 'demarches' || p.type === 'demenagement' ? liveItems().filter(i => i.cat === 'assurance' || i.cat === 'abonnement').length : 0;
    return `<section class="card flex min-w-0 flex-col p-4 sm:p-5">
      <div class="flex items-start gap-3">${iconTile(pt.icon, pt.tone)}
        <div class="min-w-0 flex-1">
          ${txt(`projects.${p.id}.title`, p.title, 'placeholder="Nom du projet" aria-label="Nom du projet"', 'bare text-base font-bold')}
          <div class="flex flex-wrap items-center gap-x-2 gap-y-1">${sel(`projects.${p.id}.type`, p.type, PTYPES, 'bare w-auto py-1 text-xs font-semibold text-slate-500 dark:text-slate-400')}${finished ? pillOf('ok', 'Terminé') : p.date ? dueTag(p.date, false, '') : ''}</div>
        </div>
        <button type="button" class="icon-btn" data-life-edit="${p.id}" title="Replier" aria-label="Replier le projet">${ic('chevron-up', 'h-5 w-5')}</button>
      </div>
      <div class="mt-3 grid gap-3 sm:grid-cols-2">${field(p.type === 'voyage' ? 'Départ' : 'Échéance', dateIn(`projects.${p.id}.date`, p.date, p.type === 'voyage' ? 'Départ' : 'Échéance'))}</div>
      <div class="mt-4 flex items-center gap-3 text-xs muted">${bar(total ? done / total : 0, finished ? 'bg-emerald-500' : 'bg-indigo-500')}<span class="shrink-0 tabular-nums">${done}/${total} étape${pl(total)}</span></div>
      <div class="mt-3 flex-1">${checklist(`projects.${p.id}.steps`, p.steps, { dates: true, ph: 'Ajouter une étape…', doneLabel: 'Étapes faites' })}</div>
      ${contracts ? `<div class="mt-3 flex items-center justify-between gap-2 rounded-xl bg-violet-500/[0.07] px-3 py-2 text-xs"><span class="muted">${contracts} assurance${pl(contracts)} et abonnement${pl(contracts)} suivi${pl(contracts)} dans le hub</span>${linkBtn('data-action="nav" data-view="contrats"', 'Voir')}</div>` : ''}
      ${notesBox(`projects.${p.id}.notes`, p.notes, 'pn-' + p.id)}
      ${formFoot(`projects.${p.id}`, p.id)}
    </section>`;
  }
  function viewProjets() {
    const ps = state.life.projects;
    const isDone = p => p.steps.length > 0 && p.steps.every(s => s.done);
    const sorted = [...ps].sort((a, b) => isDone(a) - isDone(b) || (a.date || '9999').localeCompare(b.date || '9999'));
    const going = ps.filter(p => !isDone(p)).length, left = sum(ps.map(p => p.steps.filter(s => !s.done).length)), late = sum(ps.map(p => overdue(p.steps)));
    return `${ps.length ? `<p class="mb-4 px-1 text-sm font-semibold">${going} projet${pl(going)} en cours<span class="font-medium muted"> · ${left} étape${pl(left)} restante${pl(left)}</span>${late ? `<span class="${REL_CLS.late}"> · ${late} en retard</span>` : ''}</p>` : ''}
    ${sorted.length ? `<div class="grid items-start gap-4 xl:grid-cols-2">${sorted.map(projectCard).join('')}</div>` : smallEmpty('rocket', 'Aucun projet pour l’instant', 'Choisis un modèle ci-dessous.')}
    <h2 class="titre-g mt-7">Nouveau projet</h2><div class="flex flex-wrap gap-2">${PROJECT_TPL.map(([k, l]) => addChip('projects', k, l, PTYPES[k].icon)).join('')}</div>
    ${footNote}`;
  }

  /* ---------- Minitaku ---------- */
  const SSTEPS = [['repere', 'Repéré'], ['candidature', 'Candidature'], ['inscrit', 'Inscrit'], ['fait', 'Fait']];
  const salonDates = s => (!s.date ? 'Date à noter' : s.end && s.end !== s.date ? `Du ${dfDay.format(parse(s.date))} au ${fmtDate(s.end)}` : fmtDate(s.date));
  function salonForm(s) {
    const total = s.steps.length, done = s.steps.filter(x => x.done).length;
    return `<section class="card flex min-w-0 flex-col p-4 sm:p-5">
      <div class="grid grid-cols-2 gap-3">
        ${field('Nom', inp(`salons.${s.id}.name`, s.name, 'placeholder="Nom du salon"'), 'col-span-2')}
        ${field('Statut', sel(`salons.${s.id}.status`, s.status, SST), 'col-span-2 sm:col-span-1')}${field('Lieu', inp(`salons.${s.id}.place`, s.place, 'placeholder="Ville, salle…"'), 'col-span-2 sm:col-span-1')}
        ${field('Début', dateIn(`salons.${s.id}.date`, s.date, 'Date de début'))}${field('Fin', dateIn(`salons.${s.id}.end`, s.end, 'Date de fin'))}
      </div>
      <div class="mt-4 flex items-center gap-3 text-xs muted">${ic('package-check', 'h-3.5 w-3.5 shrink-0')}<span class="shrink-0 font-semibold">Préparatifs</span>${bar(total ? done / total : 0, total && done === total ? 'bg-emerald-500' : 'bg-pink-500')}<span class="shrink-0 tabular-nums">${done}/${total}</span></div>
      <div class="mt-2 flex-1">${checklist(`salons.${s.id}.steps`, s.steps, { dates: true, ph: 'Ajouter un préparatif…', doneLabel: 'Préparatifs faits' })}</div>
      ${notesBox(`salons.${s.id}.notes`, s.notes, 'sn-' + s.id)}
      ${formFoot(`salons.${s.id}`, s.id)}
    </section>`;
  }
  /* Le prochain salon, en grand : où il en est et ce qu'il reste à préparer */
  function salonTicket(s) {
    const total = s.steps.length, left = s.steps.filter(x => !x.done), at = SSTEPS.findIndex(x => x[0] === s.status);
    return `<section class="card min-w-0 overflow-hidden" data-keep="salon-${s.id}">
      <div class="bg-pink-500/[0.12] p-4 sm:p-5">
        <div class="flex items-start gap-3"><div class="min-w-0 flex-1"><p class="text-sm font-bold text-pink-700 dark:text-pink-300">Prochain salon, ${relD(s.date)}</p><h2 class="mt-1 text-2xl font-extrabold leading-tight tracking-tight [overflow-wrap:anywhere]">${esc(s.name || 'Salon')}</h2><p class="mt-1 text-sm font-medium muted">${salonDates(s)}${s.place ? ` · ${esc(s.place)}` : ''}</p></div><button type="button" class="icon-btn h-11 w-11" data-life-edit="${s.id}" title="Modifier" aria-label="Modifier le salon">${ic('pencil', 'h-5 w-5')}</button></div>
        <div class="mt-4 grid grid-cols-4 gap-1.5">${SSTEPS.map(([, l], i) => `<div><div class="h-2 rounded-full ${i <= at ? 'bg-pink-500' : 'bg-slate-900/10 dark:bg-white/15'}"></div><p class="mt-1.5 truncate text-xs font-semibold ${i === at ? '' : 'muted'}">${l}</p></div>`).join('')}</div>
      </div>
      <div class="p-4 sm:px-5">${s.notes.trim() ? `${recapText(s.notes)}<div class="h-4"></div>` : ''}<div class="flex items-center gap-3"><span class="text-[15px] font-bold">Préparatifs</span>${bar(total ? (total - left.length) / total : 0, left.length ? 'bg-pink-500' : 'bg-emerald-500')}<span class="shrink-0 text-[13px] font-semibold tabular-nums">${total - left.length} sur ${total}</span></div>
        <div class="mt-1.5">${stepsRead(`salons.${s.id}.steps`, s.steps, 4)}</div>${left.length ? '' : '<p class="mt-2 text-sm muted">Tout est prêt.</p>'}</div>
    </section>`;
  }
  const salonCard = s => (editing.has(s.id) ? salonForm(s) : `<details class="card overflow-hidden" ${keep('salon-' + s.id)}><summary class="ligne cursor-pointer select-none hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.03]" style="padding-right:.75rem">${s.date ? dayTile(parse(s.date), 'violet') : iconTile('store', 'violet')}<span class="min-w-0 flex-1 py-1.5"><span class="block text-[15px] font-semibold leading-snug [overflow-wrap:anywhere]">${esc(s.name || 'Salon')}</span><span class="block text-[13px] leading-snug muted">${[s.date && activeSalon(s) ? cap(relD(s.date)) : s.date ? fmtDate(s.date) : 'Date à noter', s.place && esc(s.place)].filter(Boolean).join(' · ')}</span></span>${pillOf(SST[s.status].st, (SSTEPS.find(x => x[0] === s.status) || [0, 'Annulé'])[1])}${ic('chevron-down', 'chev h-4 w-4 shrink-0 muted transition')}</summary>
      <div class="px-4 pb-4 pt-1"><p class="mb-3 text-sm font-semibold">${salonDates(s)}</p>${recapBody({ notes: s.notes, steps: s.steps, path: `salons.${s.id}.steps`, sheets: sheetsFor(s.name) })}${recapEdit(s.id)}</div></details>`);
  function viewMinitaku() {
    const l = state.life;
    const isUp = s => activeSalon(s) && (!s.date || daysUntil(s.end || s.date) >= 0);
    const next = nextSalon(), up = l.salons.filter(s => isUp(s) && s !== next).sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
    const past = l.salons.filter(s => !isUp(s)).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const title = (t, n) => `<h2 class="titre-g mt-6">${t}<small>${n}</small></h2>`;
    return `
    <div class="grid items-start gap-x-6 xl:grid-cols-2"><div class="min-w-0">
      ${next ? (editing.has(next.id) ? salonForm(next) : salonTicket(next)) : up.length ? '' : smallEmpty('store', 'Aucun salon à venir', 'Ajoute ceux que tu as repérés : tu suivras la candidature et les préparatifs.')}
      ${up.length ? `${title(next ? 'Salons suivants' : 'Salons à venir', up.length)}<div class="space-y-2.5">${up.map(salonCard).join('')}</div>` : ''}
      <button type="button" class="btn btn-soft mt-3 min-h-[48px] w-full" data-life-add="salons" data-kind="">${ic('plus')}Ajouter un salon</button>
      ${past.length ? `<details class="mt-3" ${keep('salons-past')}><summary class="flex min-h-[44px] cursor-pointer select-none items-center gap-2 px-1 text-sm font-semibold muted">${ic('history')}Salons passés ou annulés (${past.length})${ic('chevron-down', 'chev h-4 w-4 transition')}</summary><div class="space-y-2.5">${past.map(salonCard).join('')}</div></details>` : ''}
    </div><div class="mt-6 min-w-0 space-y-5 xl:mt-0">
      <section class="card p-4 sm:p-5">${panelHead('list-todo', 'indigo', 'À faire', 'Commandes, fabrication, réseaux sociaux… avec une date si besoin')}
        ${checklist('mkTodo', l.mkTodo, { dates: true, ph: 'Ajouter une tâche…', doneLabel: 'Faites' })}</section>
      <section class="card p-4 sm:p-5">${panelHead('lightbulb', 'amber', 'À penser', 'Idées de produits, contacts, salons à repérer…')}
        ${checklist('mkIdeas', l.mkIdeas, { ph: 'Noter une idée…', doneLabel: 'Traitées' })}</section>
    </div></div>${footNote}`;
  }

  /* ---------- Carnet ---------- */
  /* Mise en forme d'une note, sans rien changer à son texte. Reconnus : les titres (ligne en MAJUSCULES, commençant par un emoji,
     ou suivie d'une liste), les puces, les étapes « 1. », les jours « J3 · … » et « libellé : valeur ». */
  const NT = {
    emoji: /^((?:\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]{2})[\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}\p{Extended_Pictographic}]*)\s*(\S.*)$/u,
    li: /^[·•▪*–-]\s+(\S.*)$/, step: /^(\d{1,2})[.)]\s+(\S.*)$/, day: /^(J ?\d{1,3}|\d{1,2} ?h(?: ?\d{2})?)\s*[·•:–-]\s*(\S.*)$/, kv: /^(?=[^:]{2,46}:\s)((?:[^.:()?!]|\([^()]*\)|[?!](?=\s*:))+?)\s*:\s+(\S.*)$/,
    link: /(https?:\/\/[^\s<>"']*[^\s<>"'.,;:!?)]|(?:\+\d{2,3}|\b0)(?:[ .-]?\d){8,10}(?!\d))/,
  };
  /* Que des lettres : un code ou un numéro en majuscules n'est pas un titre */
  const caps = t => { const x = t.replace(/\([^()]*\)/g, '').replace(/\s*:$/, ''); return /\p{L}{3}/u.test(x) && /^[\p{L}\s'’&/,-]+$/u.test(x) && x === x.toUpperCase(); };
  function noteParts(body) {
    const secs = [{ icon: '', title: '', sub: '', rows: [] }], last = () => secs[secs.length - 1];
    const head = (t, icon = '') => {
      const m = /^(.+?)\s*\(([^()]+)\)\s*(?:[:,]\s*(.+))?$/.exec(t = t.replace(/\s*:$/, '')), title = m ? m[1] : t;
      secs.push({ icon, title: caps(title) ? cap(title.toLowerCase()) : title, sub: m ? [m[2], m[3]].filter(Boolean).join(' · ') : '', rows: [] });
    };
    String(body || '').split(/\n\s*\n/).forEach(b => {
      const lines = b.split('\n').map(x => x.trim()).filter(Boolean);
      let gap = true;
      const put = (k, t, n = '') => { last().rows.push({ k, t, n, gap }); gap = false; };
      lines.forEach((t, i) => {
        const next = lines[i + 1] || ''; let m;
        if ((m = NT.li.exec(t))) put('li', m[1]);
        else if ((m = NT.step.exec(t))) put('step', m[2], m[1]);
        else if ((m = NT.day.exec(t))) put('day', m[2], m[1]);
        else if (!i && t.length <= 90 && !NT.emoji.test(next) && (m = NT.emoji.exec(t))) head(m[2], m[1]);
        else if ((i ? NT.li.test(next) : next) && t.length <= 60 && caps(t)) head(t); // en milieu de bloc, ce peut être un code : il faut une liste dessous
        else if ((m = NT.kv.exec(t)) && m[1].includes(' ') && caps(m[1])) { head(m[1]); put('p', cap(m[2])); }
        else if (!i && t.length <= 60 && NT.li.test(next) && !/[.;,!?]$/.test(t)) head(t);
        else put('p', t);
      });
    });
    return secs.filter((s, i) => i || s.rows.length);
  }
  /* Adresses de sites et numéros de téléphone cliquables */
  const rich = t => String(t).split(NT.link).map((x, i) => {
    if (!(i % 2)) return esc(x);
    const web = x.startsWith('http');
    return `<a class="font-medium text-indigo-600 underline underline-offset-2 dark:text-indigo-300" ${web ? `href="${esc(x)}" target="_blank" rel="noopener noreferrer"` : `href="tel:${x.replace(/[^\d+]/g, '')}"`}>${esc(web ? x.replace(/^https?:\/\/(?:www\.)?/, '') : x)}</a>`;
  }).join('');
  const STRONG = 'font-semibold text-slate-900 dark:text-white';
  function rowsHTML(rows) {
    const say = t => { const m = NT.kv.exec(t); return m ? `<b class="${STRONG}">${rich(m[1])} :</b> ${rich(m[2])}` : rich(t); };
    const mark = { li: () => '<span class="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500"></span>', step: r => `<span class="grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold tabular-nums ${TONES.indigo}">${r.n}</span>`, day: r => `<span class="mt-px min-w-[2.75rem] shrink-0 self-start rounded-lg px-1.5 py-0.5 text-center text-[13px] font-bold tabular-nums ${TONES.indigo}">${esc(r.n)}</span>` };
    let out = '';
    for (let i = 0, j; i < rows.length; i = j) {
      const k = rows[i].k, top = i ? 'mt-3' : '';
      for (j = i + 1; j < rows.length && rows[j].k === k; j++);
      const run = rows.slice(i, j), pairs = k === 'li' && run.length > 2 ? run.map(r => NT.kv.exec(r.t)) : [null];
      if (k === 'p') out += run.map((r, x) => `<p class="${!i && !x ? '' : r.gap || !x ? 'mt-3' : 'mt-1'}">${say(r.t)}</p>`).join('');
      else if (pairs.every(m => m && m[1].length <= 40 && m[2].length <= 40)) out += `<ul class="${top} divide-y divide-slate-200/70 dark:divide-white/[0.06]">${pairs.map(m => `<li class="grid grid-cols-2 gap-3 py-1.5"><span class="muted">${rich(m[1])}</span><span class="${STRONG}">${rich(m[2])}</span></li>`).join('')}</ul>`;
      else out += `<ul class="${top} ${k === 'li' ? 'space-y-1.5' : 'space-y-2.5'}">${run.map(r => `<li class="flex gap-3">${mark[k](r)}<span class="min-w-0 flex-1">${say(r.t)}</span></li>`).join('')}</ul>`;
    }
    return out && `<div class="text-[15px] leading-relaxed text-slate-700 [overflow-wrap:anywhere] dark:text-slate-300">${out}</div>`;
  }
  /* full : page du carnet (une carte par partie, sur deux colonnes s'il n'y a pas d'ordre à suivre) ; sinon, dans une fiche */
  function noteHTML(body, full = false) {
    const secs = noteParts(body), titled = secs.filter(s => s.title).length;
    const flow = full && titled > 2 && !secs.some(s => s.rows.some(r => r.k === 'day' || r.k === 'step'));
    const part = (s, i) => `<section ${full ? `data-part="${i}"` : ''} class="${full && (s.title || !titled) ? 'card mb-4 scroll-mt-24 break-inside-avoid p-4 sm:p-5' : full ? 'mb-4' : i ? 'mt-5' : ''}">
        ${s.title ? `<h3 class="flex items-start gap-2.5 ${s.rows.length ? 'mb-2.5' : ''}">${s.icon ? `<span class="text-lg leading-snug" aria-hidden="true">${esc(s.icon)}</span>` : ''}<span class="min-w-0 flex-1 [overflow-wrap:anywhere]"><span class="block text-base font-bold leading-snug">${esc(s.title)}</span>${s.sub ? `<span class="block text-[13px] leading-snug muted">${esc(cap(s.sub))}</span>` : ''}</span></h3>` : ''}${rowsHTML(s.rows)}</section>`;
    if (!full) return secs.map(part).join('');
    const jump = titled > 3 ? `<nav class="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0 ${flow ? 'lg:hidden' : ''}" aria-label="Parties de la note">${secs.map((s, i) => (s.title ? `<button type="button" class="fchip" data-action="note-part" data-value="${i}">${esc(s.title)}</button>` : '')).join('')}</nav>` : '';
    const intro = flow && !secs[0].title ? part(secs[0], 0) : '', rest = secs.map((s, i) => (intro && !i ? '' : part(s, i))).join('');
    return `${jump}<div class="${flow ? '' : 'max-w-3xl'}">${intro}<div class="${flow ? 'gap-4 xl:columns-2' : ''}">${rest}</div></div>`;
  }
  /* « Voyage : valise » → dossier « Voyage », dès que deux notes au moins le partagent */
  const noteTitle = n => { const m = /^(.{2,30}?)\s*:\s*(\S.*)$/.exec(n.title.trim()); return m ? [m[1], cap(m[2])] : ['', n.title.trim()]; };
  function folders(ns) {
    const by = new Map(), out = [], rest = [];
    ns.forEach(n => { const k = norm(noteTitle(n)[0]); by.set(k, [...(by.get(k) || []), n]); });
    by.forEach((v, k) => { if (k && v.length > 1) out.push([noteTitle(v[0])[0], v]); else rest.push(...v); });
    return rest.length ? [...out, ['', rest]] : out;
  }
  function folderIcon(name, list) {
    const t = norm(name + ' ' + list.map(n => n.title).join(' '));
    return !name ? ['sticky-note', 'text-amber-500'] : /\bcoach\b/.test(t) ? ['dumbbell', 'text-emerald-500'] : /\b(voyage|vacances|sejour|valise|itineraire)\b/.test(t) ? ['plane', 'text-sky-500'] : ['folder', 'text-violet-500'];
  }
  /* Ce que contient la note, en une ligne : ses parties, sinon son début */
  function noteSub(n) {
    if (n.kind === 'gift') { const k = n.who.reduce((s, p) => s + p.items.filter(i => !i.done).length, 0); return `${n.who.length} personne${pl(n.who.length)} · ${k} idée${pl(k)}`; }
    const secs = noteParts(n.body), titles = secs.map(s => s.title).filter(Boolean);
    return titles.length > 1 ? titles.join(' · ') : n.body.trim().split('\n')[0] || 'Note vide';
  }
  function viewCarnet() {
    const ns = state.life.notes, groups = folders(ns), open = ns.find(n => n.id === ui.note), cur = open || (groups[0] && groups[0][1][0]); // sur grand écran, la première note est déjà ouverte
    const person = (n, p) => `<div class="card min-w-0 p-3">
        <div class="flex items-center gap-1 pl-1">${ic('user-round', 'h-4 w-4 shrink-0 text-violet-500')}${inp(`notes.${n.id}.who.${p.id}.name`, p.name, 'placeholder="Nom de la personne" aria-label="Nom de la personne"', 'bare !text-base font-bold')}${del(`notes.${n.id}.who.${p.id}`, 'Retirer la personne')}</div>
        ${checklist(`notes.${n.id}.who.${p.id}.items`, p.items, { ph: 'Ajouter une idée de cadeau…', doneLabel: 'Déjà offerts' })}
      </div>`;
    const gifts = n => `<div class="grid items-start gap-4 xl:grid-cols-2">${n.who.map(p => person(n, p)).join('')}</div>
        <button type="button" class="btn btn-soft mb-4 mt-4" data-life-person="${n.id}">${ic('user-plus')}Ajouter une personne</button>`;
    const form = n => `<div class="card mb-4 p-4 sm:p-5">${field('Titre', inp(`notes.${n.id}.title`, n.title, 'placeholder="Titre de la note"'))}
        <p class="mt-1.5 text-xs muted">« Voyage : valise » et « Voyage : budget » se rangent ensemble, dans un dossier Voyage.</p>
        ${n.kind === 'gift' && !n.body ? '' : `${field(n.kind === 'gift' ? 'Autres notes' : 'Texte', `<textarea class="input ${n.kind === 'gift' ? 'min-h-[6rem]' : 'min-h-[50dvh]'} resize-y !text-[15px] leading-relaxed [field-sizing:content]" data-life="notes.${n.id}.body" placeholder="Écris ici…">${esc(n.body)}</textarea>`, 'mt-4')}
        <p class="mt-1.5 text-xs muted">Une ligne en MAJUSCULES ou qui commence par un emoji fait un titre ; un tiret « - » fait une liste.</p>`}
        ${formFoot(`notes.${n.id}`, n.id)}</div>`;
    const reader = n => {
      const [dir, name] = noteTitle(n), edit = editing.has(n.id);
      return `<section class="min-w-0 ${open ? '' : 'hidden lg:block'}" data-hit>
        <button type="button" class="btn btn-ghost -ml-3 -mt-2 mb-1 lg:hidden" data-action="nav" data-view="carnet">${ic('chevron-left')}Toutes les notes</button>
        <div class="mb-4 flex items-start gap-3"><div class="min-w-0 flex-1">${dir ? `<p class="text-[13px] font-semibold text-indigo-600 dark:text-indigo-300">${esc(dir)}</p>` : ''}<h2 class="text-2xl font-extrabold leading-tight tracking-tight [overflow-wrap:anywhere]">${esc(name) || 'Note sans titre'}</h2></div>
          <button type="button" class="btn ${edit ? 'btn-primary' : 'btn-soft'} shrink-0" data-life-edit="${n.id}">${edit ? `${ic('check')}Terminé` : `${ic('pencil')}Modifier`}</button></div>
        ${edit ? form(n) : ''}${n.kind === 'gift' ? gifts(n) : ''}${edit ? '' : n.body.trim() ? noteHTML(n.body, true) : n.kind === 'gift' ? '' : `<p class="card px-5 py-10 text-center text-sm muted">Cette note est vide.</p>`}
      </section>`;
    };
    const row = (n, dir) => {
      const on = n === cur;
      return `<li><button type="button" class="relative flex min-h-[3.25rem] w-full items-center gap-2 py-2 pl-4 pr-3 text-left transition hover:bg-slate-900/[0.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500/60 dark:hover:bg-white/[0.03] ${on ? 'lg:bg-indigo-600/10 lg:dark:bg-indigo-500/15' : ''}" data-action="note" data-id="${n.id}" ${on ? 'aria-current="true"' : ''}><span class="min-w-0 flex-1"><span class="block text-[15px] font-semibold leading-snug [overflow-wrap:anywhere] ${on ? 'lg:text-indigo-700 lg:dark:text-indigo-300' : ''}">${esc((dir ? noteTitle(n)[1] : n.title.trim()) || 'Note sans titre')}</span><span class="block truncate text-[13px] leading-snug muted">${esc(noteSub(n))}</span></span>${ic('chevron-right', 'h-4 w-4 shrink-0 muted lg:hidden')}</button></li>`;
    };
    const add = `<div class="flex flex-wrap gap-2">${NOTE_TPL.map(([t, i]) => addChip('notes', t === 'Note libre' ? '' : t, t, i)).join('')}</div>`;
    const list = groups.map(([dir, l]) => { const [icon, tone] = folderIcon(dir, l); return `<section class="mb-5"><h2 class="titre-g">${ic(icon, `h-4 w-4 self-center ${tone}`)}${esc(dir || (groups.length > 1 ? 'Autres notes' : 'Notes'))}<small>${l.length}</small></h2><ul class="card groupe overflow-hidden">${l.map(n => row(n, dir)).join('')}</ul></section>`; }).join('');
    const foot = `<p class="mt-6 flex items-start gap-2 text-xs muted">${ic('shield-alert', 'mt-0.5 h-3.5 w-3.5 shrink-0')}N’y note pas de mots de passe ni de codes bancaires : ces notes sont enregistrées en clair dans ce navigateur.</p>${footNote}`;
    if (!cur) return `<div class="card mx-auto max-w-2xl px-6 py-12 text-center"><p class="text-sm font-semibold">Ton carnet est vide</p><p class="mb-5 mt-1 text-sm muted">Garde ici les infos que tu cherches toujours : tailles, idées cadeaux, numéros de contrats, contacts utiles…</p><div class="[&>div]:justify-center">${add}</div></div>${foot}`;
    return `<div class="grid items-start gap-x-8 lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[18rem_minmax(0,1fr)]">
      <div class="no-scrollbar min-w-0 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto ${open ? 'hidden lg:block' : ''}">
        <details class="mb-5" ${keep('note-new')}><summary class="btn btn-soft w-full cursor-pointer select-none">${ic('plus')}Nouvelle note</summary><div class="mt-3">${add}</div></details>${list}</div>
      ${reader(cur)}
    </div>${foot}`;
  }

  /* ---------- Carte de la vue d'ensemble ---------- */
  /* ---------- Accueil « Aujourd'hui » : la semaine ---------- */
  /* Ce qui tombe dans la semaine, du lundi au dimanche (off = 0 : en cours, 1 : la suivante).
     Tout ce qui est dépassé va dans « late », quelle que soit la semaine : les jours ne gardent que l'à-venir. */
  const emptyDay = date => ({ date, items: [], steps: [], bdays: [], outings: [], salons: [], cancels: [] });
  /* Étapes, résiliations, anniversaires, sorties et salons rangés dans leurs jours ; spread : un salon de plusieurs jours est écrit sur chacun */
  function fillDays(days, from, end, spread = false) {
    const l = state.life, inside = d => !!d && d >= from && d <= end, day = d => days.find(x => x.date === d);
    upcomingSteps(daysUntil(end)).filter(x => inside(x.i.d)).forEach(x => day(x.i.d).steps.push(x));
    cancelWatch().filter(x => inside(x.ci.by)).forEach(x => day(x.ci.by).cancels.push(x));
    birthdays(daysUntil(end)).filter(x => inside(x.date)).forEach(x => day(x.date).bdays.push(x));
    l.outings.filter(o => !o.done && inside(o.d)).sort(byD).forEach(o => day(o.d).outings.push(o));
    l.salons.filter(s => activeSalon(s) && s.date && s.date <= end && (s.end || s.date) >= from).forEach(s => (spread ? days.filter(d => d.date >= s.date && d.date <= (s.end || s.date)) : [day(s.date < from ? from : s.date)]).forEach(d => d.salons.push(s)));
    return days;
  }
  function weekData(off = 0) {
    const T = fmt(today()), start = fmt(addDays(monday(today()), 7 * off)), end = fmt(addDays(parse(start), 6));
    const from = start < T ? T : start, inWeek = d => !!d && d >= from && d <= end;
    const days = Array.from({ length: 7 }, (_, i) => fmt(addDays(parse(start), i))).filter(d => d >= from).map(emptyDay);
    const day = d => days.find(x => x.date === d);
    const live = liveItems().filter(isReminder), lateItems = live.filter(i => statusOf(i) === 'late').sort(byDate);
    live.filter(i => inWeek(i.nextDate) && !lateItems.includes(i)).sort(byDate).forEach(i => day(i.nextDate).items.push(i));
    days.forEach(d => d.items.sort((a, b) => (a.time || '99').localeCompare(b.time || '99')));
    const steps = upcomingSteps(daysUntil(end));
    fillDays(days, from, end);
    return { off, start, end, days, late: { items: lateItems, steps: steps.filter(x => x.i.d < T) }, todo: sum(days.map(d => d.items.length + d.steps.length)) };
  }
  /* Case ronde d'une étape, d'une séance ou d'un article (« rien » : le clic ne doit pas ouvrir la ligne) */
  const rond = (path, on, label = 'Fait', cls = '') => `<label class="rond ${cls}" data-action="rien"><input type="checkbox" data-life="${path}" ${on ? 'checked' : ''} title="${label}" aria-label="${label}" /></label>`;
  const EV_COL = { violet: ['#7c3aed', '#a78bfa'], orange: ['#c2410c', '#fb923c'], sky: ['#0284c7', '#38bdf8'], amber: ['#b45309', '#fbbf24'], emerald: ['#047857', '#34d399'], indigo: ['#4f46e5', '#818cf8'] };
  const evCol = e => (e.it ? catColor(e.it.cat) : EV_COL[e.tone][isDark() ? 1 : 0]);
  const evIcon = e => (e.it ? CATS[e.it.cat].icon : e.icon);
  const evSub = e => (e.it ? [e.it.time && hourText(e.it.time), e.it.asset && esc(e.it.asset), kmLead(e.it) && relLabel(e.it)].filter(Boolean).join(' · ') : e.sub || '');
  const evTitle = e => (e.it ? esc(e.it.title) : e.t);
  const evAttrs = e => (e.it ? `data-swipe data-action="edit" data-id="${e.it.id}" tabindex="0"` : e.attrs || '');
  const toView = (v, recap) => `data-action="nav" data-view="${v}" ${recap ? `data-recap="${esc(recap)}"` : ''} tabindex="0"`, toForme = (v, i) => `data-action="forme" data-value="${v}" ${i >= 0 ? `data-recap="${v === 'menus' ? 'menu' : 'seance'}-${i}"` : ''} tabindex="0"`;
  const stepRecap = path => { const [list, id] = path.split('.'); return list === 'projects' ? 'projet-' + id : list === 'salons' ? 'salon-' + id : ''; };
  const stepEv = x => ({ icon: x.view === 'minitaku' ? 'store' : 'rocket', tone: x.view === 'minitaku' ? 'violet' : 'indigo', t: esc(x.i.t), sub: esc(x.src), attrs: toView(x.view, stepRecap(x.path)), right: s => rond(`${x.path}.done`, false, 'Fait', s) });
  const sportEv = (i, off) => { const d = state.life.sport.days[i]; return { icon: 'dumbbell', tone: 'emerald', sport: true, t: esc(d.a), sub: num(d.min) ? `${num(d.min)} min` : '', done: !off && d.done, attrs: toForme('seances', i), right: s => (off ? '' : rond(`sport.days.${i}.done`, d.done, 'Séance faite', s)) }; };
  const mealsOf = date => { const m = state.life.meals[(parse(date).getDay() + 6) % 7]; return [m.midi.trim(), m.soir.trim()]; };
  const dayIdx = date => (parse(date).getDay() + 6) % 7;
  const cancelEv = x => ({ icon: 'calendar-x', tone: 'amber', t: `Dernier jour pour résilier : ${esc(x.it.title)}`, sub: `Sinon reconduit le ${fmtDate(x.ci.term)}`, attrs: `data-action="edit" data-id="${x.it.id}" tabindex="0"` });
  /* Tout ce qui tombe un jour donné, dans l'ordre d'affichage (les menus à part) */
  function dayEvents(d, off, sport = true) {
    const l = state.life, si = dayIdx(d.date);
    return [
      ...d.salons.map(s => ({ icon: 'store', tone: 'violet', t: esc(s.name || 'Salon'), sub: [s.place && esc(s.place), s.end && s.end !== s.date && `du ${dfDay.format(parse(s.date))} au ${dfDay.format(parse(s.end))}`].filter(Boolean).join(' · '), attrs: toView('minitaku', 'salon-' + s.id) })),
      ...d.bdays.map(x => ({ icon: x.memory ? 'heart' : 'cake', tone: x.memory ? 'violet' : 'orange', t: esc(bdayTitle(x)), sub: [x.age && `${x.age} ans`, x.gifts.length && `${x.gifts.length} idée${pl(x.gifts.length)} cadeau`].filter(Boolean).join(' · '), attrs: toView('loisirs') })),
      ...d.outings.map(o => ({ icon: 'calendar-heart', tone: 'sky', t: esc(o.t || 'Sortie'), sub: [o.who && `Avec ${o.who}`, o.place].filter(Boolean).map(esc).join(' · '), attrs: toView('loisirs', 'sortie-' + o.id) })),
      ...tripsOn(d.date).map(x => ({ icon: 'plane', tone: 'sky', t: `${esc(x.p.title.replace(/\s*\([^)]*\)\s*$/, '') || 'Voyage')}${x.plan ? ` : jour ${x.n}` : ''}`, sub: esc(x.t.length > 110 ? x.t.slice(0, 108).trim() + '…' : x.t), attrs: toView('projets', x.recap) })),
      ...d.cancels.map(cancelEv),
      ...d.items.map(it => ({ it })),
      ...d.steps.map(stepEv),
      ...(sport && l.sport.days[si].a.trim() ? [sportEv(si, off)] : []),
    ];
  }
  /* Vie perso jour par jour entre deux dates, pour le calendrier du mois : ce qui a eu lieu avant aujourd'hui, ce qui vient ensuite
     (les séances de la semaine type ne vont pas au-delà de 14 jours) */
  function calendar(from, to) {
    const l = state.life, T = fmt(today()), out = new Map(), put = (d, e) => { if (d >= from && d <= to) out.set(d, [...(out.get(d) || []), e]); }, past = d => !!d && d < T;
    l.outings.filter(o => past(o.d)).forEach(o => put(o.d, { icon: 'calendar-heart', tone: 'sky', t: esc(o.t || 'Sortie'), sub: [o.who && `Avec ${o.who}`, o.place].filter(Boolean).map(esc).join(' · '), done: true, attrs: toView('loisirs', 'sortie-' + o.id) }));
    const hist = new Set(l.sport.hist.map(h => h.d));
    l.sport.hist.forEach(h => put(h.d, { icon: 'dumbbell', tone: 'emerald', t: esc(h.t || 'Séance'), sub: h.min ? `${h.min} min` : '', done: true, attrs: toView('sport') }));
    l.sport.days.forEach((d, i) => { const x = fmt(addDays(monday(today()), i)); if (d.done && d.a.trim() && past(x) && !hist.has(x)) put(x, { ...sportEv(i, 0), right: null }); });
    l.salons.filter(s => past(s.date) && s.status !== 'refuse').forEach(s => { for (let d = s.date, k = 0; past(d) && d <= (s.end || s.date) && k < 60; d = fmt(addDays(parse(d), 1)), k++) put(d, { icon: 'store', tone: 'violet', t: esc(s.name || 'Salon'), sub: esc(s.place || ''), done: true, attrs: toView('minitaku', 'salon-' + s.id) }); });
    upcomingSteps(-1).forEach(x => put(x.i.d, { ...stepEv(x), late: true }));
    const start = from > T ? from : T; if (start > to) return out;
    const end = fmt(addDays(monday(today()), 6));
    fillDays(Array.from({ length: daysBetween(parse(start), parse(to)) + 1 }, (_, i) => emptyDay(fmt(addDays(parse(start), i)))), start, to, true)
      .forEach(d => dayEvents(d, d.date <= end ? 0 : 1, daysUntil(d.date) < 14 && !hist.has(d.date)).forEach(e => put(d.date, e)));
    return out;
  }
  /* Nouvelle sortie à une date, ouverte sur son nom */
  function newOuting(d) { const row = { ...NEW.outings('_'), d: D(d) }; state.life.outings.push(row); editing.add(row.id); refresh({ path: `outings.${row.id}.t`, scroll: true }); }
  const evLine = e => e.it ? lineItem(e.it, { sub: e.sub ?? `<span class="muted">${evSub(e)}</span>` })
    : `<li class="ligne ${e.right ? '' : 'pr-3'}" ${evAttrs(e)}><span class="grid h-8 w-8 shrink-0 place-items-center rounded-lg ${TONES[e.tone]}">${ic(e.icon)}</span><div class="min-w-0 flex-1">${lineTitle(`<span class="${e.done ? 'fait' : ''}">${e.t}</span>`)}${e.sub ? `<div class="text-[13px] leading-snug muted">${e.sub}</div>` : ''}</div>${e.side || ''}${e.right ? e.right('') : ''}</li>`;
  const mealEv = date => { const [m, s] = mealsOf(date); return m || s ? { icon: 'utensils', tone: 'orange', t: [m, s].filter(Boolean).map(esc).join(', puis '), sub: m && s ? 'Menus de midi et du soir' : m ? 'Menu de midi' : 'Menu du soir', attrs: toForme('menus', dayIdx(date)) } : null; };
  const lateEvs = w => [...w.late.items.map(it => ({ it, sub: `<span class="${REL_CLS.late}">${relLabel(it)}</span>${it.asset ? `<span class="muted"> · ${esc(it.asset)}</span>` : ''}` })), ...w.late.steps.map(x => ({ ...stepEv(x), sub: `<span class="${REL_CLS.late}">En retard de ${humanDur(-daysUntil(x.i.d))}</span> · ${esc(x.src)}` }))];
  const dayName = date => { const n = daysUntil(date); return n === 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : `${DAYS[dayIdx(date)]} ${parse(date).getDate()}`; };
  /* Ce qui a été fait dans la semaine : échéances validées et séances cochées */
  function weekDone(start, end) {
    const out = state.items.flatMap(it => it.history.filter(h => h.date >= start && h.date <= end).map(h => ({ date: h.date, t: it.title, id: it.id })));
    state.life.sport.days.forEach((d, i) => { if (d.done && d.a.trim()) out.push({ date: fmt(addDays(parse(start), i)), t: d.a }); });
    return out;
  }
  const doneLine = x => `<li class="ligne pr-3" ${x.id ? `data-action="edit" data-id="${x.id}" tabindex="0"` : ''}><span class="grid h-8 w-8 shrink-0 place-items-center rounded-lg ${TONES.emerald}">${ic('check')}</span><div class="min-w-0 flex-1">${lineTitle(esc(x.t))}</div></li>`;
  const weekSeg = off => `<div class="choix" role="group" aria-label="Semaine affichée">${['Cette semaine', 'Semaine prochaine'].map((t, i) => `<button type="button" class="${off === i ? 'on' : ''}" data-action="week" data-value="${i}" aria-pressed="${off === i}">${t}</button>`).join('')}</div>`;
  const doneText = c => `${c.done.length} faite${pl(c.done.length)} sur ${c.total}`;
  /* La semaine sur téléphone : une frise de sept jours, puis la suite (aujourd'hui est déjà en haut de la page) */
  function weekList(c) {
    const { w, off, T } = c, dates = Array.from({ length: 7 }, (_, i) => fmt(addDays(parse(w.start), i)));
    const sel = dates.includes(ui.weekDay) ? ui.weekDay : '';
    const count = d => { const x = w.days.find(y => y.date === d); return x ? dayEvents(x, off).filter(e => !e.done).length : 0; };
    const strip = `<div class="mb-4 grid grid-cols-7 gap-1">${dates.map(d => { const n = count(d), past = d < T, on = sel ? d === sel : d === T; return `<button type="button" class="flex h-[4.25rem] flex-col items-center justify-center gap-0.5 rounded-2xl transition ${on ? 'bg-indigo-600 text-on' : past ? 'muted' : 'hover:bg-slate-900/5 dark:hover:bg-white/[0.06]'} ${d === T && !on ? 'ring-2 ring-inset ring-indigo-500/60' : ''}" data-action="week-day" data-value="${d}" aria-pressed="${d === sel}" aria-label="${DAYS[dayIdx(d)]} ${parse(d).getDate()}${n ? `, ${n} à faire` : ''}"><span class="text-xs font-semibold">${DAYS[dayIdx(d)].slice(0, 3)}.</span><span class="text-lg font-extrabold leading-tight tabular-nums">${parse(d).getDate()}</span><span class="flex h-[5px] gap-[3px]">${'<i class="h-[5px] w-[5px] rounded-full bg-current"></i>'.repeat(Math.min(n, 4))}</span></button>`; }).join('')}</div>`;
    const next = `<button type="button" class="-my-2 inline-flex min-h-[40px] items-center gap-1 text-[13px] font-bold text-indigo-700 dark:text-indigo-300" data-action="week" data-value="${off ? 0 : 1}">${off ? `${ic('chevron-left')}Cette semaine` : `Semaine prochaine${ic('chevron-right')}`}</button>`;
    const head = `<div class="mb-2 flex items-center justify-between gap-3"><h2 class="titre-g !mb-0">${off ? 'La semaine prochaine' : 'La semaine'}</h2>${next}</div>`;
    const progress = off ? '' : `<div class="mb-4 flex items-center gap-3 px-1 text-[13px] font-semibold" title="Fait cette semaine">${bar(c.total ? c.done.length / c.total : 0, 'bg-emerald-500')}<span class="shrink-0 muted">${doneText(c)}</span></div>`;
    const days = w.days.filter(d => (sel ? d.date === sel : off || d.date !== T)).map(d => {
      const evs = dayEvents(d, off), meal = !off && (sel || daysUntil(d.date) <= 1) ? mealEv(d.date) : null;
      return evs.length || meal ? lineGroup(dayName(d.date), evs.filter(e => !e.done).length || '', [...evs.map(evLine), ...(meal ? [evLine(meal)] : [])]) : '';
    }).join('');
    const past = sel && sel < T ? c.done.filter(x => x.date === sel) : [];
    const body = (past.length ? lineGroup(`Fait le ${DAYS[dayIdx(sel)].toLowerCase()} ${parse(sel).getDate()}`, past.length, past.map(doneLine)) : '') + days;
    return head + strip + progress + (body || `<p class="mb-5 px-1 text-sm muted">${sel ? (sel < T ? 'Aucune tâche validée ce jour-là.' : 'Rien ce jour-là.') : 'Plus rien de prévu d’ici dimanche.'}</p>`) + (sel ? `<p class="mb-5 text-center"><button type="button" class="btn btn-soft" data-action="week-day" data-value="${sel}">Revoir toute la semaine</button></p>` : '');
  }

  /* Accueil 2 : l'agenda, jour par jour */
  function weekAgenda(c) {
    const block = e => { const col = evCol(e), r = e.it ? roundDone(e.it) : e.right ? e.right('') : ''; return `<li class="relative flex min-h-[2.9rem] cursor-pointer items-center gap-2.5 rounded-xl py-0.5 pl-3 ${r ? 'pr-0.5' : 'pr-3'} transition hover:brightness-110" style="background:${hexA(col, 0.12)}" ${evAttrs(e)}><span style="color:${col}">${ic(evIcon(e), 'h-[18px] w-[18px]')}</span><div class="min-w-0 flex-1 py-1">${lineTitle(`<span class="${e.done ? 'fait' : ''}">${evTitle(e)}</span>`)}${evSub(e) ? `<div class="text-[13px] leading-snug muted">${evSub(e)}</div>` : ''}</div>${r}</li>`; };
    const days = c.w.days.map(d => {
      const now = d.date === c.T, evs = dayEvents(d, c.off), [m, s] = c.off ? ['', ''] : mealsOf(d.date);
      return `<section class="mb-5 grid grid-cols-[3rem_minmax(0,1fr)] gap-3"><div class="flex flex-col items-center gap-0.5 pt-0.5"><span class="text-[13px] font-semibold ${now ? 'text-indigo-700 dark:text-indigo-300' : 'muted'}">${DAYS[dayIdx(d.date)].slice(0, 3)}.</span><span class="grid h-11 w-11 place-items-center rounded-2xl text-xl font-extrabold tabular-nums ${now ? 'bg-indigo-600 text-on' : ''}">${parse(d.date).getDate()}</span></div><div class="min-w-0"><ul class="space-y-1.5">${evs.map(block).join('')}</ul>${m || s ? `<button type="button" class="mt-1.5 flex min-h-[32px] max-w-full items-center gap-2 px-3 text-left text-[13px] font-medium muted" ${toForme('menus', dayIdx(d.date))}>${ic('utensils', 'h-3.5 w-3.5 shrink-0')}<span class="truncate">${[m, s].filter(Boolean).map(esc).join(' · ')}</span></button>` : evs.length ? '' : '<p class="flex min-h-[2.9rem] items-center px-3 text-sm muted">Rien de prévu</p>'}</div></section>`;
    }).join('');
    const late = c.nLate ? `<button type="button" class="mb-5 flex min-h-[48px] w-full items-center gap-3 rounded-2xl bg-red-500/15 px-4 text-left text-[15px] font-bold text-red-700 dark:text-red-400" data-action="goto" data-view="all" data-status="late">${ic('triangle-alert', 'h-5 w-5 shrink-0')}<span class="flex-1">${c.nLate} chose${pl(c.nLate)} en retard</span>${ic('chevron-right', 'h-5 w-5')}</button>` : '';
    return weekSeg(c.off) + late + days;
  }

  /* Accueil 3 : une seule chose à la fois, la plus pressée d'abord */
  function weekFocus(c) {
    const T = c.T, q = [...c.w.late.items.map(it => ({ it, k: it.id })), ...c.w.late.steps.map(x => ({ x, k: x.i.id }))];
    c.w.days.forEach(d => {
      d.items.forEach(it => q.push({ it, k: it.id })); d.steps.forEach(x => q.push({ x, k: x.i.id }));
      const si = dayIdx(d.date), s = state.life.sport.days[si]; if (d.date === T && s.a.trim() && !s.done) q.push({ si, k: 'sport' });
    });
    const skip = ui.weekSkip || []; q.sort((a, b) => skip.indexOf(a.k) - skip.indexOf(b.k)); // les choses passées vont à la fin
    const seg = `<div class="mb-5"><div class="flex gap-1">${Array.from({ length: Math.min(c.total, 20) }, (_, i) => `<span class="h-2 flex-1 rounded-full ${i < Math.round(c.done.length * Math.min(c.total, 20) / c.total) ? 'bg-emerald-500' : 'bg-slate-900/10 dark:bg-white/10'}"></span>`).join('')}</div><p class="mt-2 text-sm font-semibold">${doneText(c)}</p></div>`;
    if (!q.length) return `${seg}<section class="card grid place-items-center px-6 py-14 text-center"><span class="grid h-16 w-16 place-items-center rounded-3xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">${ic('party-popper', 'h-8 w-8')}</span><h2 class="mt-5 text-2xl font-extrabold">Tout est fait</h2><p class="mt-1 text-sm muted">Plus rien à faire cette semaine.</p></section>`;
    const f = q[0], it = f.it, line = x => (x.it ? lineItem(x.it) : evLine(x.x ? stepEv(x.x) : sportEv(x.si, 0)));
    const soft = (attrs, icon, t) => `<button type="button" class="btn btn-soft min-h-[48px] flex-1 px-2" ${attrs}>${icon ? ic(icon, 'h-4 w-4 shrink-0') : ''}${t}</button>`;
    let icon, tag, title, text, done, more = '';
    if (it) {
      icon = catIcon(it.cat, 'lg'); tag = pillOf(statusOf(it), relLabel(it)); title = esc(it.title);
      text = [`${dateLabel(it)} : ${fmtWhen(it)}${it.asset ? ` · ${esc(it.asset)}` : ''}`, it.notes.trim() && esc(it.notes.trim().slice(0, 160))].filter(Boolean).join('<br>');
      done = `data-action="done" data-id="${it.id}"`;
      if (!it.autoRenew && it.cat !== 'garantie') more = soft(`data-action="postpone" data-id="${it.id}" data-n="1" data-unit="day"`, '', daysUntil(it.nextDate) <= 0 ? 'Demain' : '+ 1 jour') + soft(`data-action="postpone-menu" data-id="${it.id}" aria-haspopup="menu"`, 'calendar-clock', 'Reporter');
    } else {
      const e = f.x ? stepEv(f.x) : sportEv(f.si, 0);
      icon = `<span class="grid h-12 w-12 place-items-center rounded-2xl ${TONES[e.tone]}">${ic(e.icon, 'h-6 w-6')}</span>`; title = e.t; text = e.sub;
      tag = f.x ? pillOf(dueSt(f.x.i.d) || 'ok', cap(relD(f.x.i.d))) : pillOf('urgent', 'Aujourd’hui');
      done = `data-life-tick="${f.x ? `${f.x.path}.done` : `sport.days.${f.si}.done`}"`;
    }
    return `${seg}<section class="card mb-6 p-5 sm:p-7"><div class="flex items-center justify-between gap-3">${icon}${tag.replace('text-[11px]', 'text-[13px]')}</div><h2 class="mt-5 text-3xl font-extrabold leading-tight tracking-tight [overflow-wrap:anywhere]">${title}</h2><p class="mt-2 leading-relaxed muted">${text}</p><button type="button" class="btn btn-primary mt-6 min-h-[56px] w-full text-base" ${done}>${ic('check', 'h-5 w-5')}C’est fait</button><div class="mt-2.5 flex gap-2.5">${more}${q.length > 1 ? soft(`data-action="week-skip" data-value="${f.k}"`, 'skip-forward', 'Passer') : ''}</div></section>
      ${q.length > 1 ? lineGroup('Ensuite', q.length - 1, q.slice(1, 7).map(line)) : ''}`;
  }

  /* Accueil sur grand écran : les sept jours côte à côte */
  function weekBoard(c) {
    const { w, off, T } = c;
    const mini = e => { const col = evCol(e); const r = e.it ? roundDone(e.it, 's') : e.right ? e.right('s') : ''; return `<div class="relative cursor-pointer rounded-xl px-2.5 pb-2.5 pt-1.5 transition hover:brightness-110" style="background:${hexA(col, 0.12)}" ${evAttrs(e).replace('data-swipe', '')}><div class="flex h-8 items-center justify-between"><span style="color:${col}">${ic(evIcon(e))}</span><span class="-mr-1.5 flex">${r}</span></div><div class="hyphens-auto text-[13px] font-semibold leading-snug [overflow-wrap:break-word] ${e.done ? 'fait' : ''}">${evTitle(e)}</div>${evSub(e) ? `<div class="mt-0.5 text-xs leading-snug muted">${evSub(e)}</div>` : ''}</div>`; };
    const col = date => {
      const now = date === T, d = w.days.find(x => x.date === date), [m, s] = off ? ['', ''] : mealsOf(date);
      const inner = d ? dayEvents(d, off).map(mini).join('') : c.done.filter(x => x.date === date).map(x => `<div class="flex items-start gap-1.5 rounded-xl bg-slate-900/[0.04] px-2 py-2 dark:bg-white/[0.05]"><span class="pt-0.5 text-emerald-600 dark:text-emerald-400">${ic('check')}</span><span class="min-w-0 text-xs font-medium leading-snug muted [overflow-wrap:break-word]">${esc(x.t)}</span></div>`).join('');
      return `<section class="card flex min-h-[13rem] min-w-0 flex-col gap-2 p-2.5 ${now ? '!border-indigo-500/50 !bg-indigo-500/10' : ''}"><h3 class="flex items-baseline justify-between px-1 pb-1 text-sm font-bold ${now ? 'text-indigo-700 dark:text-indigo-300' : 'muted'}">${DAYS[dayIdx(date)].slice(0, 3)}.<span class="text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">${parse(date).getDate()}</span></h3>${inner}${m || s ? `<button type="button" class="mt-auto border-t border-slate-200/70 px-1 pt-2 text-left text-xs font-medium leading-relaxed muted dark:border-white/[0.07]" ${toForme('menus', dayIdx(date))}>${[m, s].filter(Boolean).map(t => `<span class="block">${esc(t)}</span>`).join('')}</button>` : ''}</section>`;
    };
    return `<div class="mb-4 flex flex-wrap items-center gap-4"><div class="flex-1"><h2 class="text-lg font-extrabold tracking-tight">Semaine du ${dfDayMonth.format(parse(w.start))}</h2><p class="mt-0.5 text-sm muted">${off ? 'La semaine prochaine' : doneText(c)}</p></div><div class="w-[22rem] [&>.choix]:mb-0">${weekSeg(off)}</div></div><div class="mb-4 grid grid-cols-7 gap-2.5">${Array.from({ length: 7 }, (_, i) => col(fmt(addDays(parse(w.start), i)))).join('')}</div>`;
  }

  /* ---------- Accueil « Aujourd'hui » : les blocs ---------- */
  /* [titre, icône, place] ; place sur grand écran : « large » à gauche, « carte » à droite (rangées sur deux colonnes), « plein » sur toute la largeur.
     « demi » : petite carte, deux de front sur téléphone. L'ordre est celui d'origine. */
  const BLOCS = {
    sport: ['Séance du jour', 'dumbbell', 'carte'], menu: ['Menu', 'utensils', 'demi'], poids: ['Poids', 'scale', 'demi'],
    habitudes: ['Habitudes', 'flame', 'carte'], courses: ['Courses', 'shopping-cart', 'carte'], semaine: ['La semaine', 'calendar-days', 'plein'],
    avenir: ['Prochaines dates', 'calendar-clock', 'large'], proches: ['Proches', 'users', 'carte'],
  };
  /* Ordre choisi sur cet appareil ; un bloc ajouté depuis se range après celui qui le précède à l'origine */
  function blocOrder() {
    const def = Object.keys(BLOCS), out = state.settings.blocs.ordre.filter(k => def.includes(k));
    def.forEach((k, i) => { if (!out.includes(k)) out.splice(out.indexOf(def[i - 1]) + 1, 0, k); });
    return out;
  }
  function onBloc(v) {
    const [act, k] = v.split(':'), b = state.settings.blocs, order = blocOrder(), i = order.indexOf(k), j = i + (act === 'up' ? -1 : 1);
    if (act === 'edit') ui.homeEdit = !ui.homeEdit;
    else if (act === 'reset') state.settings.blocs = { ordre: [], off: [] };
    else if (act === 'toggle') b.off = b.off.includes(k) ? b.off.filter(x => x !== k) : [...b.off, k];
    else if (i >= 0 && order[j]) { [order[i], order[j]] = [order[j], order[i]]; b.ordre = order; }
    if (act !== 'edit') save();
    renderView();
    const back = fEl('view').querySelector(`[data-action="bloc"][data-value="${v}"]:not(:disabled)`); if (back) back.focus({ preventScroll: true });
  }
  function blocEditor() {
    const order = blocOrder(), off = state.settings.blocs.off;
    const btn = (act, k, icon, label, dis) => `<button type="button" class="icon-btn disabled:opacity-25" data-action="bloc" data-value="${act}:${k}" aria-label="${label} : ${BLOCS[k][0]}" ${dis ? 'disabled' : ''}>${ic(icon, 'h-[18px] w-[18px]')}</button>`;
    return `<section class="card mb-6 max-w-2xl p-4 sm:p-5"><div class="mb-2 flex items-center gap-3"><div class="min-w-0 flex-1"><h2 class="font-bold">Personnaliser l’accueil</h2><p class="text-sm muted">Sur cet appareil seulement. Les retards et la journée restent en tête.</p></div><button type="button" class="btn btn-primary shrink-0" data-action="bloc" data-value="edit">Terminé</button></div>
      <ul class="groupe">${order.map((k, i) => { const on = !off.includes(k); return `<li class="flex min-h-[3rem] items-center gap-1"><button type="button" class="flex min-h-[2.75rem] min-w-0 flex-1 items-center gap-3 text-left" data-action="bloc" data-value="toggle:${k}" aria-pressed="${on}" title="${on ? 'Masquer' : 'Afficher'}"><span class="${on ? 'text-indigo-600 dark:text-indigo-300' : 'muted'}">${ic(on ? 'eye' : 'eye-off', 'h-[18px] w-[18px]')}</span><span class="min-w-0 flex-1 truncate text-[15px] font-semibold ${on ? '' : 'muted line-through'}">${BLOCS[k][0]}</span></button>${btn('up', k, 'arrow-up', 'Monter', i === 0)}${btn('down', k, 'arrow-down', 'Descendre', i === order.length - 1)}</li>`; }).join('')}</ul>
      <button type="button" class="btn btn-ghost mt-2 px-2.5" data-action="bloc" data-value="reset">Revenir à l’origine</button></section>`;
  }
  /* Carte d'un bloc : le titre entier ouvre la page */
  const bloc = (k, attrs, sub, body) => `<section class="card mb-3 min-w-0 p-4 xl:mb-4"><h2><button type="button" class="-mt-1.5 flex min-h-[2.5rem] w-full items-center gap-2 text-left text-[15px] font-bold" ${attrs}><span class="text-indigo-600 dark:text-indigo-300">${ic(BLOCS[k][1], 'h-[18px] w-[18px]')}</span><span class="min-w-0 flex-1 truncate">${BLOCS[k][0]}</span>${sub ? `<span class="shrink-0 text-[13px] font-semibold muted">${sub}</span>` : ''}<span class="-mr-1 shrink-0 muted">${ic('chevron-right')}</span></button></h2>${body}</section>`;
  const goView = v => `data-action="nav" data-view="${v}"`;
  /* Ce qui vient après la semaine en cours : échéances, étapes, résiliations, sorties, anniversaires, salons, départs */
  function nextDates(days = 45) {
    const from = fmt(addDays(monday(today()), 7)), to = fmt(addDays(today(), days)), inside = d => !!d && d >= from && d <= to;
    return [
      ...liveItems().filter(i => isReminder(i) && inside(i.nextDate)).map(it => ({ it, d: it.nextDate })),
      ...cancelWatch().filter(x => inside(x.ci.by)).map(x => ({ ...cancelEv(x), d: x.ci.by })),
      ...upcomingSteps(days).filter(x => inside(x.i.d)).map(x => ({ ...stepEv(x), d: x.i.d })),
      ...between(from, to).map(e => ({ ...e, attrs: toView(e.view, e.recap) })),
    ].sort((a, b) => a.d.localeCompare(b.d));
  }
  const BLOC = {
    jour(c, shown) {
      const evs = dayEvents(c.w.days.find(d => d.date === c.T), 0).filter(e => !(e.sport && shown.includes('sport'))), late = lateEvs(c.w), left = evs.filter(e => !e.done).length;
      const more = late.length > 8 ? `<p class="-mt-3 mb-5 text-center"><button type="button" class="btn btn-ghost px-3 text-[13px]" data-action="goto" data-view="all" data-status="late">+ ${late.length - 8} autres en retard</button></p>` : '';
      const s = state.life.sport.days[todayIdx()], sport = shown.includes('sport') && s.a.trim() && !s.done, soon = c.w.days.filter(d => d.date > c.T).map(d => [d, dayEvents(d, 0)[0]]).find(x => x[1]);
      return (late.length ? lineGroup('En retard', late.length, late.slice(0, 8).map(evLine), 'text-red-600 dark:text-red-400') + more : '')
        + (evs.length ? lineGroup('Aujourd’hui', left || '', evs.map(evLine))
          : `<section class="mb-5"><h2 class="titre-g">Aujourd’hui</h2><div class="card flex items-center gap-3 p-4"><span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl ${TONES.emerald}">${ic('sun', 'h-5 w-5')}</span><p class="min-w-0 flex-1 text-[15px] font-semibold leading-snug">${sport ? 'Ta séance, et rien d’autre' : late.length ? 'Rien d’autre de prévu' : 'Rien de prévu'}<span class="block text-[13px] font-medium muted">${soon ? `Ensuite, ${dayName(soon[0].date).toLowerCase()} : ${evTitle(soon[1])}` : 'Profite de ton temps libre !'}</span></p></div></section>`);
    },
    sport() {
      const sp = state.life.sport, ti = todayIdx(), d = sp.days[ti], name = d.a.trim(), p = SPORT.planFor(name), live = SPORT.current(), n = p ? p.items.filter(x => x.x.trim()).length : 0;
      const next = sp.days.findIndex((x, i) => i > ti && x.a.trim() && !x.done), min = num(d.min) || (p ? SPORT.planMin(p) : 0);
      const title = live ? esc(live.t) : name ? esc(name) : 'Repos', sub = live ? 'Séance en cours' : d.done && name ? 'Séance faite, bravo !' : name ? [n && `${n} exercice${pl(n)}`, min && `environ ${min} min`].filter(Boolean).join(' · ') : next >= 0 ? `Prochaine : ${DAYS[next].toLowerCase()}, ${esc(sp.days[next].a.trim())}` : 'Rien de prévu d’ici dimanche';
      const go = (attrs, t) => `<button type="button" class="btn btn-primary mt-3 min-h-[44px] w-full" ${attrs}>${ic('play')}${t}</button>`;
      return bloc('sport', toForme('seances', ti), '', `<div class="flex items-center gap-2"><div class="min-w-0 flex-1"><p class="text-lg font-extrabold leading-snug [overflow-wrap:anywhere] ${d.done && name && !live ? 'fait' : ''}">${title}</p>${sub ? `<p class="text-[13px] muted">${sub}</p>` : ''}</div>${name && !live ? rond(`sport.days.${ti}.done`, d.done, 'Séance faite') : ''}</div>
        ${live ? go(goView('sport'), 'Reprendre') : name && !d.done && p ? go(`data-sport="start" data-p="${p.id}"`, 'Commencer') : ''}${SPORT.weekDots()}`);
    },
    menu() {
      const ti = todayIdx(), [midi, soir] = mealsOf(fmt(today())), row = (t, v) => `<p class="text-[13px] leading-snug"><span class="block muted">${t}</span><span class="text-[15px] font-semibold [overflow-wrap:anywhere]">${v ? esc(v) : '<span class="font-medium muted">À choisir</span>'}</span></p>`;
      return bloc('menu', toForme('menus', ti), '', `<div class="space-y-2">${row('Midi', midi)}${row('Soir', soir)}</div>`);
    },
    poids() {
      const w = weightStats(), T = fmt(today()), now = state.life.poids.find(p => p.d === T && num(p.kg)), trend = w && w.perWeek != null ? `${w.perWeek > 0.05 ? '+' : w.perWeek < -0.05 ? '−' : '±'}${nf1.format(Math.abs(w.perWeek))} kg/sem.` : '';
      return bloc('poids', toForme('poids'), '', `${w ? `<p class="text-2xl font-extrabold leading-none tabular-nums">${nf1.format(w.avg)}<span class="text-sm font-bold muted"> kg</span></p><p class="mt-1 text-[13px] leading-snug muted">${[trend || 'Moyenne sur 7 jours', w.goal && w.left > 0.05 && `encore ${nf1.format(w.left)} kg`].filter(Boolean).join(' · ')}</p>` : '<p class="text-[13px] muted">Ta première pesée :</p>'}
        <label class="mt-2.5 flex items-center gap-2"><input class="input min-w-0 flex-1 px-3 py-1.5 tabular-nums" inputmode="decimal" enterkeyhint="done" data-pesee placeholder="Peser" value="${now ? esc(now.kg.replace('.', ',')) : ''}" aria-label="Poids du jour en kilos" /><span class="text-[13px] muted">kg</span></label>`);
    },
    habitudes() {
      const h = HABITS.home();
      return bloc('habitudes', goView('habitudes'), h.n ? (h.left ? `${h.n - h.left}/${h.n}` : 'Tout est fait') : '', h.n ? `<ul>${h.html}</ul>` : '<p class="text-[13px] muted">Une petite chose à cocher chaque jour ? Commence ici.</p>');
    },
    courses() {
      const l = state.life.shopping.filter(i => !i.done).sort((a, b) => !!b.u - !!a.u);
      return bloc('courses', goView('courses'), l.length || '', l.length ? `<ul>${l.slice(0, 5).map(i => `<li class="flex min-h-[2.75rem] items-center gap-2"><div class="min-w-0 flex-1">${lineTitle(esc(i.t))}${i.u || i.q ? `<p class="truncate text-[13px] leading-snug muted">${[i.u && '<span class="font-semibold text-red-600 dark:text-red-400">Urgent</span>', i.q && esc(i.q)].filter(Boolean).join(' · ')}</p>` : ''}</div><button type="button" class="rond -mr-2" data-course="tap" data-v="${esc(i.id)}" aria-label="${esc(i.t)} : acheté"><span>${ic('check')}</span></button></li>`).join('')}</ul>${l.length > 5 ? `<p class="mt-1 text-[13px] muted">et ${l.length - 5} autre${pl(l.length - 5)}</p>` : ''}` : '<p class="text-[13px] muted">Rien à acheter.</p>');
    },
    semaine: (c, shown, wide) => `<div class="pt-2">${wide ? weekBoard(c) : weekList(c)}</div>`,
    avenir() {
      const l = nextDates(), line = e => (e.it ? lineItem(e.it, { right: lineDate(e.it) }) : evLine({ ...e, sub: [cap(relD(e.d)), e.sub].filter(Boolean).join(' · '), side: sideText(shortDate(parse(e.d))) }));
      return l.length ? lineGroup('Prochaines dates', l.length, l.slice(0, 8).map(line)) + (l.length > 8 ? `<p class="-mt-3 mb-5 text-center"><button type="button" class="btn btn-ghost px-3 text-[13px]" ${goView('timeline')}>Voir le calendrier${ic('arrow-right', 'h-3.5 w-3.5')}</button></p>` : '') : '';
    },
    proches(c, shown) {
      const ps = state.life.people.filter(p => p.name.trim()), late = ps.filter(p => seen(p).late), bd = shown.includes('avenir') ? [] : birthdays(45).slice(0, 3), nb = birthdays(366).find(x => !x.memory); if (!ps.length) return ''; // les anniversaires sont déjà dans « Prochaines dates »
      const row = (icon, t, sub, right = '') => `<li class="flex min-h-[2.75rem] items-center gap-3"><span class="text-indigo-600 dark:text-indigo-300">${ic(icon, 'h-[18px] w-[18px]')}</span><div class="min-w-0 flex-1">${lineTitle(t)}<p class="text-[13px] leading-snug muted">${sub}</p></div>${right}</li>`;
      const rows = [...late.slice(0, 4).map(p => row('user-round-check', esc(p.name), `Pas vu depuis ${humanDur(seen(p).since)}`, `<button type="button" class="rond -mr-2" data-life-seen="${p.id}" title="Vu aujourd’hui" aria-label="Vu aujourd’hui : ${esc(p.name)}"><span>${ic('check')}</span></button>`)),
        ...bd.map(x => row(x.memory ? 'heart' : 'cake', esc(bdayTitle(x)), [cap(bdayLabel(x)), x.age && `${x.age} ans`, x.gifts.length && `${x.gifts.length} idée${pl(x.gifts.length)} cadeau`].filter(Boolean).join(' · ')))];
      return bloc('proches', goView('loisirs'), late.length ? `${late.length} à revoir` : '', rows.length ? `<ul>${rows.join('')}</ul>` : `<p class="text-[13px] muted">Tout le monde est à jour.${nb ? ` Prochain anniversaire : ${esc(nb.p.name)}, ${bdayLabel(nb)}.` : ''}</p>`);
    },
  };
  /* Pesée du jour tapée sur l'accueil : remplace celle du matin ; champ vidé = pesée retirée */
  function weigh(v) {
    const l = state.life.poids, T = fmt(today()), kg = num(v), p = l.find(x => x.d === T);
    if (!String(v).trim() && p && !p.cm) l.splice(l.indexOf(p), 1);
    else if (kg < 20 || kg > 400) { if (String(v).trim()) toast('Pesée illisible', 'Tape ton poids en kilos, par exemple 78,4.', null, 'info'); }
    else if (p) p.kg = S(v, 6); else l.push({ id: uid(), d: T, kg: S(v, 6), cm: '' });
    refresh();
  }
  /* Les blocs affichés : la journée à gauche et les cartes à droite sur grand écran ; à la suite sur téléphone, deux « demi » voisins de front */
  function homeBlocs(c0, c) {
    const wide = isWide(), shown = blocOrder().filter(k => !state.settings.blocs.off.includes(k)), parts = [];
    ['jour', ...shown].forEach(k => {
      const h = BLOC[k](k === 'semaine' ? c : c0, shown, wide), place = k === 'jour' ? 'large' : BLOCS[k][2]; if (!h) return;
      let g = parts[parts.length - 1];
      if (place === 'plein' || !g || g.full) parts.push(g = { full: place === 'plein', a: [], b: [] });
      (wide && place !== 'large' && place !== 'plein' ? g.b : g.a).push({ h, demi: place === 'demi' });
    });
    const all = l => l.map(x => x.h).join(''), cards = (l, n) => (l.length < 2 ? all(l) : `<div class="${n === 3 ? 'columns-3' : 'columns-2'} gap-4 [&>*]:break-inside-avoid">${all(l)}</div>`);
    if (!wide) return parts.map(g => g.a.map((x, i, l) => { const y = l[i + 1]; if (x.pris) return ''; if (!x.demi || !y || !y.demi) return x.h; y.pris = true; return `<div class="grid grid-cols-2 gap-3">${x.h}${y.h}</div>`; }).join('')).join('');
    return parts.map(g => (!g.b.length ? all(g.a) : !g.a.length ? cards(g.b, 3) : `<div class="mb-2 grid items-start gap-6 ${g.b.length > 1 ? 'grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]' : 'grid-cols-2'}"><div class="min-w-0">${all(g.a)}</div><div class="min-w-0 pt-0.5">${cards(g.b, 2)}</div></div>`)).join('');
  }
  function weekCtx(off) {
    const w = weekData(off), ti = todayIdx(), done = off ? [] : weekDone(w.start, w.end), nLate = w.late.items.length + w.late.steps.length;
    const sportLeft = off ? 0 : state.life.sport.days.filter((d, i) => i >= ti && d.a.trim() && !d.done).length;
    return { off, w, done, nLate, T: fmt(today()), total: done.length + nLate + w.todo + sportLeft };
  }
  function weekView() {
    const off = ui.weekOff ? 1 : 0, mode = state.settings.home, c = weekCtx(off), c0 = off ? weekCtx(0) : c;
    const h = new Date().getHours(), d = c0.w.days.find(x => x.date === c0.T), s = state.life.sport.days[todayIdx()], n = d.items.length + d.steps.length + (s.a.trim() && !s.done ? 1 : 0);
    const what = [c0.nLate && `<b class="text-red-600 dark:text-red-400">${c0.nLate} chose${pl(c0.nLate)} en retard</b>`, n && `<b>${n} à faire aujourd’hui</b>`].filter(Boolean).join(' et ');
    const head = `<div class="mb-5 flex flex-wrap items-center gap-x-6 gap-y-3"><p class="min-w-0 flex-1 basis-60 text-[15px] leading-snug">${h >= 18 || h < 5 ? 'Bonsoir' : 'Bonjour'} ! ${what || 'Rien d’urgent, tout est sous contrôle'}.</p>
      <div class="flex w-full items-center gap-2 sm:w-auto"><div class="choix !mb-0 min-w-0 flex-1 sm:w-80" role="group" aria-label="Présentation de l’accueil">${Object.entries(HOMES).map(([k, [l]]) => `<button type="button" class="${mode === k ? 'on' : ''}" data-action="home" data-value="${k}" aria-pressed="${mode === k}">${l}</button>`).join('')}</div>${mode === 'liste' ? `<button type="button" class="icon-btn shrink-0 ${ui.homeEdit ? 'text-indigo-600 dark:text-indigo-300' : ''}" data-action="bloc" data-value="edit" aria-expanded="${!!ui.homeEdit}" title="Personnaliser l’accueil" aria-label="Personnaliser l’accueil">${ic('sliders-horizontal', 'h-[18px] w-[18px]')}</button>` : ''}</div></div>`;
    const body = mode === 'liste' ? (ui.homeEdit ? blocEditor() : '') + homeBlocs(c0, c) : `<div class="mx-auto max-w-2xl">${mode === 'focus' ? weekFocus(c0) : weekAgenda(c)}</div>`;
    return homeBanner() + head + body;
  }

  /* ---------- Événements ---------- */
  const NEW = {
    people: k => ({ id: uid(), name: '', rel: REL[k] ? k : 'ami', last: '', every: { ami: '4', famille: '2', collegue: '8' }[k] || '', birth: '', notes: '' }),
    outings: k => ({ id: uid(), t: k === '_' ? '' : k, d: '', who: '', place: '', done: false }),
    projects: k => { const tp = PROJECT_TPL.find(x => x[0] === k) || PROJECT_TPL[PROJECT_TPL.length - 1]; return { id: uid(), type: tp[0], title: '', date: '', notes: '', steps: tp[2].map(step) }; },
    salons: () => ({ id: uid(), name: '', date: '', end: '', place: '', status: 'repere', notes: '', steps: T_SALON.map(step) }),
    notes: k => ({ id: uid(), title: k, body: '', kind: GIFT_TPL.includes(k) ? 'gift' : '', who: GIFT_TPL.includes(k) ? [{ id: uid(), name: '', items: [] }] : [] }),
    poids: () => ({ id: uid(), d: fmt(today()), kg: '', cm: '' }),
    supps: k => { const c = SUPPS.find(x => x[0] === k) || ['', '', 'matin', '']; return { id: uid(), t: c[0], dose: c[1], when: c[2], n: c[3], log: [] }; },
  };
  const FOCUS = { people: 'name', outings: 't', projects: 'title', salons: 'name', notes: 'title', poids: 'kg', supps: 't' };
  const DEL_LABEL = { people: 'Proche retiré', outings: 'Sortie supprimée', projects: 'Projet supprimé', salons: 'Salon supprimé', notes: 'Note supprimée', who: 'Personne retirée', items: 'Idée retirée', steps: 'Étape supprimée', shopping: 'Article retiré', poids: 'Pesée supprimée', supps: 'Complément retiré', habits: 'Habitude retirée' };
  let saveTimer = null, pending = null, ptrDown = false, inClick = false;
  const later = () => { unsaved = true; clearTimeout(saveTimer); saveTimer = setTimeout(save, 400); };
  /* Re-rendu : tout de suite après un clic sur nos boutons ; sinon après le clic en cours
     (un champ quitté au clic ne doit pas faire disparaître le bouton visé) ou après le déplacement du focus (Tab) */
  function refresh(focus = null) {
    pending = { focus: focus || (pending && pending.focus) };
    unsaved = true;
    clearTimeout(saveTimer);
    if (ptrDown) return;
    if (inClick) flush(); else setTimeout(flush, 0);
  }
  function flush() {
    if (!pending || ptrDown) return;
    const f = pending.focus; pending = null;
    const a = document.activeElement, mine = a && fEl('view').contains(a) && a.dataset;
    const toSel = (k, v) => `[data-${k.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}="${CSS.escape(v)}"]`;
    let sel = '';
    if (f ? f.path === 'course-q' : a && a.id === 'course-q') sel = '#course-q';
    else if (f) sel = f.path.startsWith('new:') ? toSel('lifeNew', f.path.slice(4)) : toSel('life', f.path);
    else if (mine) { const k = ['life', 'lifeNew', 'lifeDel', 'lifeSeen', 'supp', 'habit', 'habitDay', 'habitOpen', 'habitEdit'].find(x => a.dataset[x]); if (k) sel = toSel(k, a.dataset[k]) + (k === 'habitDay' ? toSel('d', a.dataset.d) : ''); }
    let pos = null; try { if (!f && mine && typeof a.selectionStart === 'number') pos = a.selectionStart; } catch (_) {}
    const y = fEl('main').scrollTop;
    save(); renderAll(); fEl('main').scrollTop = y;
    if (!sel) return;
    const n = document.querySelector(sel);
    if (!n) return;
    n.focus({ preventScroll: true });
    if (f && f.scroll) n.scrollIntoView({ block: 'center', behavior: 'smooth' });
    if (pos != null) try { n.setSelectionRange(pos, pos); } catch (_) {}
  }
  document.addEventListener('pointerdown', () => { ptrDown = true; }, true);
  const up = () => { ptrDown = false; if (pending) setTimeout(flush, 0); };
  document.addEventListener('pointerup', up, true);
  document.addEventListener('pointercancel', up, true);
  document.addEventListener('toggle', e => { const k = e.target.dataset && e.target.dataset.keep; if (k) { if (e.target.open) openSet.add(k); else openSet.delete(k); } }, true);

  function addNew(el, keepFocus) {
    const t = el.value.trim(), a = walk(el.dataset.lifeNew);
    if (!t || !Array.isArray(a)) return;
    a.push({ id: uid(), t: t.slice(0, 300), d: '', done: false });
    el.value = '';
    refresh(keepFocus ? { path: 'new:' + el.dataset.lifeNew } : null);
  }
  document.addEventListener('input', e => {
    if (e.target.id === 'course-q') { shop.q = e.target.value; fEl('course-body').innerHTML = shop.q.trim() ? coursesFound() : coursesBody(); icons(); return; }
    const dish = e.target.closest && e.target.closest('[data-life-dish]');
    if (dish) {
      const name = dish.dataset.lifeDish; let d = dishOf(name);
      if (!d) { d = { id: uid(), name: S(name, 120), ing: '' }; state.life.dishes.push(d); }
      d.ing = S(dish.value, 600); later(); return;
    }
    const el = e.target.closest && e.target.closest('[data-life]');
    if (!el || el.type === 'checkbox') return;
    if (setPath(el.dataset.life, el.value)) later();
  });
  document.addEventListener('change', e => {
    const st = e.target.dataset && e.target.dataset.etape;
    if (st) { const [date, i] = st.split(':'); markStep(date, +i, e.target.checked); return; }
    if (e.target.dataset && e.target.dataset.supp) { takeSupp(e.target.dataset.supp, e.target.checked); return; }
    if (e.target.dataset && e.target.dataset.pesee !== undefined) { weigh(e.target.value); return; }
    const nw = e.target.closest && e.target.closest('[data-life-new]');
    if (nw) { addNew(nw, false); return; }
    const el = e.target.closest && e.target.closest('[data-life]');
    if (!el || !setPath(el.dataset.life, el.type === 'checkbox' ? el.checked : el.value)) return;
    if (el.type === 'checkbox' || el.tagName === 'SELECT' || el.hasAttribute('data-life-r')) refresh();
    else { clearTimeout(saveTimer); save(); }
  });
  document.addEventListener('keydown', e => {
    const el = e.target;
    if (e.key === 'Enter' && !e.isComposing && el && el.id === 'course-q') { e.preventDefault(); addArticles(el.value, curList()); shop.q = ''; refresh({ path: 'course-q' }); return; }
    if (e.key !== 'Enter' || !el || !el.dataset || !el.dataset.lifeNew) return;
    e.preventDefault(); addNew(el, true);
  });
  document.addEventListener('submit', e => {
    if (e.target.id !== 'course-list') return;
    e.preventDefault();
    if (!saveList(fEl('course-list-name').value, formCtx.icon, formCtx.list)) { fEl('course-list-name').focus(); return; }
    closeModal(); refresh();
  });
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-life-giftfor],[data-life-shop],[data-life-person],[data-life-add],[data-life-del],[data-life-push],[data-life-seen],[data-life-preset],[data-life-clear],[data-life-tick],[data-life-edit],[data-life-open],[data-life-chrono],[data-life-seance0],[data-life-buy],[data-course]');
    if (!t) return;
    inClick = true;
    try { onClick(t); } finally { inClick = false; }
  });
  function onClick(t) {
    const l = state.life, ds = t.dataset;
    if (ds.course) return onCourse(t);
    if (ds.lifeGiftfor) {
      const p = l.people.find(x => x.id === ds.lifeGiftfor); if (!p) return;
      let n = l.notes.find(x => x.kind === 'gift');
      if (!n) { n = { id: uid(), title: 'Idées cadeaux', body: '', kind: 'gift', who: [] }; l.notes.unshift(n); }
      let w = n.who.find(x => norm(x.name).trim() === norm(p.name).trim());
      if (!w) { w = { id: uid(), name: p.name, items: [] }; n.who.push(w); }
      save(); nav('carnet', { note: n.id });
      setTimeout(() => { const el = document.querySelector(`[data-life-new="notes.${n.id}.who.${w.id}.items"]`); if (el) { el.scrollIntoView({ block: 'center' }); el.focus({ preventScroll: true }); } }, 80);
      return;
    }
    if (ds.lifeEdit || ds.lifeOpen) {
      const set = ds.lifeEdit ? editing : openSet, k = ds.lifeEdit || ds.lifeOpen;
      if (!set.delete(k)) set.add(k);
      const y = fEl('main').scrollTop; renderView(); fEl('main').scrollTop = y;
      return;
    }
    if (ds.lifeChrono) { const [date, i] = ds.lifeChrono.split(':'); chronoPlay(date, +i); return; }
    if (ds.lifeSeance0) { resetSession(ds.lifeSeance0); return; }
    if (ds.lifeBuy) { const s = l.supps.find(x => x.id === ds.lifeBuy); if (s && s.t.trim()) { addArticle(s.t); refresh(); toast('Ajouté aux courses', s.t); } return; }
    if (ds.lifeTick) { if (setPath(ds.lifeTick, true)) { refresh(); toast('C’est fait', '', () => { setPath(ds.lifeTick, false); refresh(); }); } return; }
    if (ds.lifeShop) {
      const { add, missing } = shoppingFromMenus();
      if (add.length) {
        const before = l.shopping.slice();
        const kept = JSON.parse(JSON.stringify(before)); add.forEach(t => addArticle(t));
        refresh();
        toast(`${add.length} article${pl(add.length)} ajouté${pl(add.length)} à la liste`, missing.length ? `Sans ingrédients : ${missing.join(', ')}.` : 'Tirés des menus de la semaine.', () => { state.life.shopping = kept; refresh(); });
      } else toast(missing.length ? 'Ingrédients à renseigner' : 'Rien à ajouter', missing.length ? `Indique les ingrédients de : ${missing.join(', ')}.` : 'Tout est déjà sur la liste, ou les menus sont vides.', null, 'info');
      return;
    }
    if (ds.lifeAdd) {
      const list = ds.lifeAdd, row = NEW[list](ds.kind || '');
      l[list].push(row); editing.add(row.id);
      if (list === 'notes') { openSet.delete('note-new'); ui.note = row.id; history.pushState(null, '', '#/carnet/' + row.id); }
      refresh({ path: row.kind === 'gift' ? `notes.${row.id}.who.${row.who[0].id}.name` : `${list}.${row.id}.${list === 'notes' && row.title ? 'body' : FOCUS[list]}`, scroll: true });
    } else if (ds.lifePerson) {
      const n = l.notes.find(x => x.id === ds.lifePerson); if (!n) return;
      const p = { id: uid(), name: '', items: [] }; n.who.push(p);
      refresh({ path: `notes.${n.id}.who.${p.id}.name` });
    } else if (ds.lifeDel) {
      const [pp, id] = split(ds.lifeDel), a = walk(pp);
      if (!Array.isArray(a)) return;
      const i = a.findIndex(x => x.id === id); if (i < 0) return;
      const [row] = a.splice(i, 1);
      refresh();
      toast(DEL_LABEL[pp.split('.').pop()] || 'Élément supprimé', row.t || row.name || row.title || '', () => { a.splice(Math.min(i, a.length), 0, row); refresh(); }, 'danger');
    } else if (ds.lifePush) {
      const a = walk(ds.lifePush);
      if (Array.isArray(a)) { a.push(step(S(ds.t))); refresh(); }
    } else if (ds.lifeSeen) {
      const p = l.people.find(x => x.id === ds.lifeSeen); if (!p) return;
      const prev = p.last; p.last = fmt(today()); refresh();
      toast('C’est noté', `${p.name || 'Ce proche'} : vu aujourd’hui.`, () => { p.last = prev; refresh(); });
    } else if (ds.lifePreset) {
      const pr = PRESETS[ds.lifePreset]; if (!pr) return;
      const apply = () => { pr.days.forEach((d, i) => { l.sport.days[i] = { a: d ? d[0] : '', min: d ? String(d[1]) : '', done: false }; }); l.sport.goal = String(pr.goal); refresh(); toast('Programme chargé', `${pr.l} : ${pr.goal} séances par semaine.`); };
      if (l.sport.days.some(d => d.a.trim())) askConfirm({ title: 'Remplacer le programme ?', text: `Les séances de la semaine seront remplacées par le modèle « ${pr.l} ».`, ok: 'Remplacer' }).then(ok => { if (ok) apply(); });
      else apply();
    } else if (ds.lifeClear === 'meals') {
      askConfirm({ title: 'Vider les menus ?', text: 'Les menus des 7 jours seront effacés.', ok: 'Vider', danger: true }).then(ok => { if (!ok) return; l.meals.forEach(m => { m.midi = ''; m.soir = ''; }); refresh(); });
    } else if (ds.lifeClear === 'sport') {
      askConfirm({ title: 'Vider le programme ?', text: 'Les séances des 7 jours seront effacées (l’historique des semaines passées est conservé).', ok: 'Vider', danger: true }).then(ok => { if (!ok) return; l.sport.days.forEach(d => { d.a = ''; d.min = ''; d.done = false; }); refresh(); });
    }
  }

  /* Depuis la recherche : déplie le récap du projet ou du salon qui contient le texte cherché */
  function reveal(view, text) {
    const n = norm(text).trim(), l = state.life; if (!n) return;
    const open = (a, name, k) => a.forEach(x => { if (norm([x[name], x.place, x.notes, ...x.steps.map(s => s.t)].join(' ')).includes(n)) openSet.add(k + x.id); });
    if (view === 'courses') { const i = l.shopping.find(x => !x.done && norm(x.t).includes(n)); if (i) shop.list = listOf(i); }
    if (view === 'projets') open(l.projects, 'title', 'projet-'); else if (view === 'minitaku') open(l.salons, 'name', 'salon-');
  }
  const VIEWS_ = { loisirs: viewLoisirs, courses: viewCourses, forme: viewForme, projets: viewProjets, minitaku: viewMinitaku, carnet: viewCarnet };
  readSteps();
  return { view: k => VIEWS_[k](), weekPlan: formeSeances, sessionHTML, sportStats, normalizeLife, demoProjects, roll, badge, refresh, supps, suppLine, keep, calendar, newOuting, evLine, evCol, onBloc, blocOrder, nextDates, weigh, between, reveal, editing, closeForms, rayonOf, weekData, weekView, birthdays, bdayTitle, nextBirthday, upcomingSteps, shoppingFromMenus, weightStats, takeSupp, SUPPS, sessionOf, stepsOf, sessionFor, markStep, recipeOf, projectOf, sheetsFor, tripsOn, recapText, openRecap, noteParts, noteHTML, folders, shop, addArticle, addArticles, parseArticle, splitArticles, shoppingLine, addQty, stepQty, artIcon, rayons, moveRayon, shopSearch, listText, saveList, buy, artForm, listForm, orderForm, CATALOGUE: CAT };
})();
