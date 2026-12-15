/* Life & Home Hub : Questionnaire de pré-remplissage. Chargé par life-home-hub.html, dans l'ordre des fichiers js/. */
'use strict';

/* ============================================================
   Questionnaire de pré-remplissage
   ============================================================ */
const Q = (() => {
  const QKEY = 'lifehomehub.questionnaire.v1';
  const ic = (n, cls = 'h-4 w-4') => `<i data-lucide="${n}" class="${cls}"></i>`;
  const nextOn = (month, day) => { const T = today(); let d = new Date(T.getFullYear(), month - 1, day); if (d < T) d = new Date(T.getFullYear() + 1, month - 1, day); return fmt(d); };
  const rollFwd = (s, n, unit) => { let d = parse(s), g = 0; const T = today(); while (d < T && g++ < 3000) d = addPeriod(d, n, unit); return fmt(d); };
  const isoOk = s => ISO.test(s || '');
  const rid = () => Math.random().toString(36).slice(2, 9);
  const fq = s => { const [n, u] = String(s).split('|'); return { n: +n, unit: u }; };
  const curYear = () => today().getFullYear();

  /* ---------- Catalogues ---------- */
  const FREQS = [['Mensuel', '1|month'], ['Bimestriel', '2|month'], ['Trimestriel', '3|month'], ['Semestriel', '6|month'], ['Annuel', '1|year'], ['Tous les 2 ans', '2|year'], ['Tous les 3 ans', '3|year'], ['Tous les 4 ans', '4|year'], ['Tous les 5 ans', '5|year'], ['Tous les 10 ans', '10|year']];
  const has = (p, k) => (p.chauf || []).includes(k) || (p.equip || []).includes(k);

  const LOG = [
    { id: 'chaudiere', t: 'Entretien chaudière', f: '1|year', note: 'Obligatoire chaque année (gaz, fioul). Garder l’attestation.', pre: p => has(p, 'gaz') || has(p, 'fioul') },
    { id: 'pac', t: 'Entretien pompe à chaleur', f: '2|year', note: 'Obligatoire tous les 2 ans pour les PAC de 4 à 70 kW.', pre: p => has(p, 'pac') },
    { id: 'ramonage', t: 'Ramonage cheminée / poêle', f: '1|year', note: 'Obligatoire au moins une fois par an ; certains règlements départementaux en exigent deux. Certificat à garder pour l’assurance.', pre: p => has(p, 'bois') || has(p, 'fioul') },
    { id: 'clim', t: 'Entretien climatisation', f: '1|year', pre: p => has(p, 'clim') },
    { id: 'radiateurs', t: 'Purge des radiateurs', f: '1|year', note: 'Idéalement à l’automne, avant la saison de chauffe.', pre: p => has(p, 'gaz') || has(p, 'fioul') || has(p, 'pac') },
    { id: 'vmc', t: 'Nettoyage VMC (bouches)', f: '6|month', pre: p => has(p, 'vmc') },
    { id: 'fosse', t: 'Vidange fosse septique', f: '4|year', pre: p => has(p, 'fosse') },
    { id: 'adoucisseur', t: 'Sel adoucisseur', f: '2|month', pre: p => has(p, 'adoucisseur') },
    { id: 'filtreeau', t: 'Filtres à eau (cartouches)', f: '3|month', pre: p => has(p, 'filtreeau') },
    { id: 'chauffeeau', t: 'Contrôle chauffe-eau (anode, détartrage)', f: '2|year' },
    { id: 'detecteurs', t: 'Test / piles détecteurs de fumée', f: '1|year', note: 'Détecteur obligatoire dans tout logement.', pre: () => true },
    { id: 'hotte', t: 'Nettoyage filtre de hotte', f: '3|month' },
    { id: 'lavelinge', t: 'Nettoyage filtre lave-linge / lave-vaisselle', f: '3|month' },
    { id: 'gouttieres', t: 'Nettoyage gouttières', f: '1|year', pre: p => p.type === 'maison' },
    { id: 'toiture', t: 'Démoussage / contrôle toiture', f: '5|year' },
    { id: 'jardin', t: 'Taille des haies', f: '1|year', pre: p => has(p, 'jardin') },
    { id: 'tondeuse', t: 'Entretien tondeuse', f: '1|year', pre: p => has(p, 'jardin') },
    { id: 'piscine', t: 'Hivernage / remise en route piscine', f: '1|year', pre: p => has(p, 'piscine') },
    { id: 'encre', t: 'Cartouches d’encre', f: '6|month', pre: p => has(p, 'imprimante') },
    { id: 'extincteur', t: 'Vérification extincteur', f: '1|year' },
  ];
  const INS = [
    { id: 'habitation', t: 'Assurance habitation', c: 20, cp: 'month', note: 'Obligatoire pour les locataires et les copropriétaires.', pre: () => true },
    { id: 'mutuelle', t: 'Mutuelle santé', c: 60, cp: 'month', pre: () => true },
    { id: 'emprunteur', t: 'Assurance emprunteur', c: 30, cp: 'month', note: 'Loi Lemoine : changeable à tout moment.', pre: p => p.statut === 'proprio' && p.credit },
    { id: 'prevoyance', t: 'Prévoyance', c: 20, cp: 'month' },
    { id: 'juridique', t: 'Protection juridique', c: 8, cp: 'month' },
    { id: 'gav', t: 'Garantie accidents de la vie', c: 12, cp: 'month' },
    { id: 'scolaire', t: 'Assurance scolaire', c: 12, cp: 'year', note: 'À renouveler à chaque rentrée.', pre: p => (p.members || []).some(m => info(m).kid) },
    { id: 'animal', t: 'Assurance animaux', c: 15, cp: 'month' },
    { id: 'telephone', t: 'Assurance téléphone', c: 8, cp: 'month' },
    { id: 'pno', t: 'Assurance propriétaire non occupant', c: 12, cp: 'month' },
  ];
  const SUBS = [
    { id: 'box', t: 'Box internet', f: '1|year', c: 35, cp: 'month', pre: () => true },
    { id: 'mobile', t: 'Forfait mobile', f: '1|year', c: 15, cp: 'month', pre: () => true },
    { id: 'energie', t: 'Contrat électricité', f: '1|year', c: 90, cp: 'month', note: 'Mensualité estimée ; régularisation une fois par an.', pre: () => true },
    { id: 'gazc', t: 'Contrat gaz', f: '1|year', c: 60, cp: 'month', pre: p => has(p, 'gaz') },
    { id: 'eau', t: 'Abonnement eau', f: '1|year', c: 30, cp: 'month' },
    { id: 'video', t: 'Streaming vidéo', f: '1|month', c: 13.49, cp: 'month' },
    { id: 'video2', t: 'Streaming vidéo (2ᵉ service)', f: '1|month', c: 8.99, cp: 'month' },
    { id: 'musique', t: 'Streaming musical', f: '1|month', c: 10.99, cp: 'month' },
    { id: 'cloud', t: 'Stockage cloud', f: '1|year', c: 29.99, cp: 'year' },
    { id: 'sport', t: 'Salle de sport', f: '1|year', c: 35, cp: 'month' },
    { id: 'presse', t: 'Presse / magazine', f: '1|year', c: 9.99, cp: 'month' },
    { id: 'jeux', t: 'Abonnement jeux vidéo', f: '1|month', c: 9.99, cp: 'month' },
    { id: 'logiciel', t: 'Logiciel / suite bureautique', f: '1|year', c: 99, cp: 'year' },
    { id: 'banque', t: 'Frais de tenue de compte / carte', f: '1|year', c: 3, cp: 'month' },
    { id: 'transport', t: 'Abonnement transports en commun', f: '1|month', c: 75, cp: 'month' },
    { id: 'alarme', t: 'Télésurveillance / alarme', f: '1|year', c: 30, cp: 'month' },
  ];
  const METERS = [
    { id: 'elec', t: 'Relevé compteur électricité', f: '1|month' },
    { id: 'gaz', t: 'Relevé compteur gaz', f: '1|month', pre: p => has(p, 'gaz') },
    { id: 'eau', t: 'Relevé compteur eau', f: '6|month' },
    { id: 'fioul', t: 'Niveau cuve fioul / commande', f: '6|month', pre: p => has(p, 'fioul') },
    { id: 'granules', t: 'Commande granulés / bois', f: '1|year', pre: p => has(p, 'bois') },
  ];
  const VMAINT = [
    { id: 'vidange', t: 'Vidange + filtre à huile', f: '1|year', km: 15000, on: true },
    { id: 'revision', t: 'Révision constructeur', f: '1|year', km: 20000, on: true },
    { id: 'frein', t: 'Liquide de frein', f: '2|year' },
    { id: 'habitacle', t: 'Filtre habitacle', f: '1|year', car: true },
    { id: 'clim', t: 'Recharge climatisation', f: '2|year', car: true },
    { id: 'bougies', t: 'Bougies d’allumage', f: '2|year', km: 60000 },
    { id: 'distribution', t: 'Courroie de distribution', f: '5|year', km: 120000, car: true },
    { id: 'chaine', t: 'Kit chaîne', f: '3|year', km: 25000, moto: true },
    { id: 'pneus', t: 'Remplacement des pneus', f: '4|year', km: 40000 },
    { id: 'batterie', t: 'Batterie', f: '5|year' },
  ];
  /* Santé : show/on dépendent de l'âge et du sexe (a = { age, sex, kid }) */
  const HEALTH = [
    { id: 'dentiste', t: 'Dentiste (contrôle)', f: '1|year', on: () => true },
    { id: 'generaliste', t: 'Médecin généraliste (bilan)', f: '1|year', show: a => !a.kid, on: () => true },
    { id: 'pediatre', t: 'Pédiatre (suivi)', f: '6|month', show: a => a.kid, on: () => true },
    { id: 'mtdents', t: 'Bilan dentaire M’T dents', f: '3|year', special: 'mtdents', note: 'Gratuit tous les 3 ans de 3 à 24 ans.', show: a => (a.age == null ? a.kid : a.age <= 24), on: a => a.age != null && a.age >= 3 && a.age <= 24 },
    { id: 'ophtalmo', t: 'Ophtalmologiste', f: '2|year' },
    { id: 'dermato', t: 'Dermatologue', f: '1|year' },
    { id: 'gyneco', t: 'Gynécologue', f: '1|year', show: a => !a.kid && a.sex !== 'H' },
    { id: 'col', t: 'Dépistage du cancer du col de l’utérus', f: a => (a.age != null && a.age < 30 ? '3|year' : '5|year'), note: 'De 25 à 29 ans : frottis tous les 3 ans. De 30 à 65 ans : test HPV tous les 5 ans.', show: a => a.sex === 'F' && (a.age == null || (a.age >= 25 && a.age <= 65)), on: a => a.age >= 25 && a.age <= 65 },
    { id: 'mammo', t: 'Mammographie de dépistage', f: '2|year', note: 'Dépistage organisé, pris en charge à 100 % de 50 à 74 ans.', show: a => a.sex === 'F' && (a.age == null || (a.age >= 50 && a.age <= 74)), on: a => a.age >= 50 && a.age <= 74 },
    { id: 'colorectal', t: 'Dépistage du cancer colorectal', f: '2|year', note: 'Test gratuit à faire chez soi tous les 2 ans de 50 à 74 ans.', show: a => !a.kid && (a.age == null || (a.age >= 50 && a.age <= 74)), on: a => a.age >= 50 && a.age <= 74 },
    { id: 'sang', t: 'Bilan sanguin', f: '1|year', show: a => !a.kid },
    { id: 'dtp', t: 'Rappel vaccin DTP (diphtérie, tétanos, polio)', f: '10|year', special: 'dtp', note: 'Rappels à 6 ans, 11-13 ans, 25, 45 et 65 ans, puis tous les 10 ans.', on: a => a.age != null },
    { id: 'grippe', t: 'Vaccin grippe', f: '1|year', special: 'autumn', note: 'Recommandé (et gratuit) dès 65 ans. Campagne d’octobre à février.', on: a => a.age >= 65 },
    { id: 'ordonnance', t: 'Renouvellement ordonnance', f: '3|month' },
    { id: 'orthodontiste', t: 'Orthodontiste', f: '6|month', show: a => a.kid },
    { id: 'lentilles', t: 'Lentilles / lunettes', f: '1|year' },
  ];
  const petType = (p, t) => (p.pets || []).some(a => a.type === t);
  const ROUT = [
    { id: 'medic', t: 'Prendre ses médicaments', f: '1|day', g: 'Quotidien' },
    { id: 'aerer', t: 'Aérer le logement (10 min)', f: '1|day', g: 'Quotidien' },
    { id: 'nourrir', t: 'Nourrir les animaux', f: '1|day', g: 'Quotidien', pre: p => (p.pets || []).length > 0 },
    { id: 'chien', t: 'Sortir le chien', f: '1|day', g: 'Quotidien', pre: p => petType(p, 'chien') },
    { id: 'vaisselle', t: 'Vider le lave-vaisselle', f: '1|day', g: 'Quotidien' },
    { id: 'poubelles', t: 'Sortir les poubelles', f: '1|week', g: 'Hebdomadaire', pre: () => true, note: 'Mets comme date le prochain jour de collecte.' },
    { id: 'tri', t: 'Sortir le tri sélectif', f: '1|week', g: 'Hebdomadaire', pre: () => true },
    { id: 'menage', t: 'Ménage / aspirateur', f: '1|week', g: 'Hebdomadaire', pre: () => true },
    { id: 'sdb', t: 'Nettoyer la salle de bain', f: '1|week', g: 'Hebdomadaire' },
    { id: 'courses', t: 'Courses et menus de la semaine', f: '1|week', g: 'Hebdomadaire' },
    { id: 'comptes', t: 'Vérifier ses comptes bancaires', f: '1|week', g: 'Hebdomadaire', pre: () => true },
    { id: 'plantes', t: 'Arroser les plantes', f: '1|week', g: 'Hebdomadaire' },
    { id: 'litiere', t: 'Changer la litière', f: '1|week', g: 'Hebdomadaire', pre: p => petType(p, 'chat') },
    { id: 'tonte', t: 'Tondre la pelouse (saison)', f: '2|week', g: 'Hebdomadaire', pre: p => has(p, 'jardin') },
    { id: 'piscine', t: 'Entretien piscine (pH, chlore)', f: '1|week', g: 'Hebdomadaire', pre: p => has(p, 'piscine') },
    { id: 'draps', t: 'Changer les draps', f: '2|week', g: 'Hebdomadaire', pre: () => true },
    { id: 'detartrage', t: 'Détartrer bouilloire / cafetière', f: '1|month', g: 'Mensuel' },
    { id: 'pression', t: 'Vérifier la pression des pneus', f: '1|month', g: 'Mensuel', pre: () => S && S.veh && S.veh.length > 0 },
    { id: 'abos', t: 'Faire le point sur les abonnements', f: '1|month', g: 'Mensuel' },
    { id: 'sauvegarde', t: 'Sauvegarder téléphone et ordinateur', f: '1|month', g: 'Mensuel' },
    { id: 'exporthub', t: 'Exporter la sauvegarde du hub', f: '1|month', g: 'Mensuel', pre: () => true },
    { id: 'frigo', t: 'Nettoyer le frigo', f: '3|month', g: 'Trimestriel et plus' },
    { id: 'papiers', t: 'Trier les papiers', f: '3|month', g: 'Trimestriel et plus' },
    { id: 'lavelinge', t: 'Cycle à vide du lave-linge (90 °C)', f: '3|month', g: 'Trimestriel et plus' },
    { id: 'vitres', t: 'Laver les vitres', f: '6|month', g: 'Trimestriel et plus' },
    { id: 'mdp', t: 'Changer les mots de passe importants', f: '6|month', g: 'Trimestriel et plus' },
    { id: 'matelas', t: 'Retourner le matelas', f: '6|month', g: 'Trimestriel et plus' },
    { id: 'pharmacie', t: 'Vérifier la trousse à pharmacie', f: '6|month', g: 'Trimestriel et plus' },
    { id: 'garderobe', t: 'Changer la garde-robe été / hiver', f: '6|month', g: 'Trimestriel et plus' },
    { id: 'contrats', t: 'Comparer les contrats (énergie, box, assurances)', f: '1|year', g: 'Trimestriel et plus', pre: () => true },
    { id: 'kitauto', t: 'Vérifier le kit de sécurité voiture', f: '1|year', g: 'Trimestriel et plus', pre: () => S && S.veh && S.veh.length > 0 },
  ];
  const RFREQS = [['Tous les jours', '1|day'], ['Tous les 2 jours', '2|day'], ['Chaque semaine', '1|week'], ['Toutes les 2 semaines', '2|week'], ...FREQS];
  const PET = [
    { id: 'vaccin', t: 'Vaccins vétérinaire', f: '1|year' },
    { id: 'parasite', t: 'Antiparasitaire', f: '3|month' },
    { id: 'vermifuge', t: 'Vermifuge', f: '6|month' },
  ];
  const CHAUF = [['gaz', 'Chaudière gaz', 'flame'], ['fioul', 'Chaudière fioul', 'droplet'], ['pac', 'Pompe à chaleur', 'fan'], ['bois', 'Poêle / cheminée / granulés', 'flame-kindling'], ['elec', 'Électrique', 'zap']];
  const EQUIP = [['clim', 'Climatisation'], ['vmc', 'VMC'], ['fosse', 'Fosse septique'], ['adoucisseur', 'Adoucisseur'], ['filtreeau', 'Filtre à eau'], ['jardin', 'Jardin'], ['piscine', 'Piscine'], ['imprimante', 'Imprimante']];
  /* Départements comptant des communes de montagne (Loi Montagne possible : à confirmer par arrêté préfectoral) */
  const MOUNTAIN = new Set('01 03 04 05 06 07 09 11 12 15 19 21 23 25 26 30 31 34 38 39 42 43 46 48 58 63 64 65 66 67 68 69 70 71 73 74 81 82 83 84 87 88 89 90 2A 2B'.split(' '));
  const deptOf = p => String(p.dept || '').trim().toUpperCase();
  const isMountain = p => MOUNTAIN.has(deptOf(p).padStart(2, '0'));
  /* Zone de la date limite de déclaration de revenus en ligne (indicative) */
  function taxDeadline(p) {
    const d = deptOf(p), n = /^\d+$/.test(d) ? +d : (d === '2A' || d === '2B' ? 20 : null);
    if (n == null) return { date: nextOn(5, 28), note: 'Date limite indicative (fin mai – début juin selon le département) : vérifie chaque année sur impots.gouv.fr.' };
    if (n <= 19) return { date: nextOn(5, 22), note: 'Départements 01 à 19 : date limite autour du 3ᵉ jeudi de mai (à vérifier chaque année).' };
    if (n <= 54) return { date: nextOn(5, 28), note: 'Départements 20 à 54 : date limite fin mai (à vérifier chaque année).' };
    return { date: nextOn(6, 5), note: 'Départements 55 et plus : date limite début juin (à vérifier chaque année).' };
  }

  /* ---------- État ---------- */
  function blank() {
    return {
      v: 2, step: 0, mode: null,
      p: { type: 'appartement', statut: 'locataire', credit: false, chauf: [], equip: [], dept: '', ramonage2: false, members: [{ rid: rid(), name: 'Moi', year: '', sex: '' }], pets: [] },
      log: {}, ins: {}, sub: {}, met: {}, rou: {}, veh: [], adm: { ppl: {}, cb: [], impots: true, avis: true, fonciere: false, secondaire: false },
      san: {}, pet: {}, gar: [], other: [], touched: {}, purgeDemo: true,
    };
  }
  /* Ajoute les identifiants stables aux lignes répétées (utile pour la mise à jour sans doublon) */
  function migrate(s) {
    const b = blank();
    s = { ...b, ...s, p: { ...b.p, ...(s.p || {}) }, adm: { ...b.adm, ...(s.adm || {}) } };
    const remap = (obj, list) => { const o = {}; list.forEach((r, i) => { if (obj && obj[i] && !obj[r.rid]) o[r.rid] = obj[i]; else if (obj && obj[r.rid]) o[r.rid] = obj[r.rid]; }); return o; };
    const fresh = l => (l || []).map(r => (r && r.rid ? r : { ...r, rid: rid() }));
    const hadRid = (s.p.members || []).every(m => m.rid);
    s.p.members = fresh(s.p.members); s.p.pets = fresh(s.p.pets);
    if (!hadRid || s.v !== 2) { s.adm.ppl = remap(s.adm.ppl, s.p.members); s.san = remap(s.san, s.p.members); s.pet = remap(s.pet, s.p.pets); }
    s.veh = fresh(s.veh).map(v => ({ m: {}, ins: { on: false }, ...v }));
    s.adm.cb = fresh(s.adm.cb); s.gar = fresh(s.gar); s.other = fresh(s.other);
    s.p.members.forEach(m => { if (m.year == null) m.year = ''; if (m.sex == null) m.sex = ''; });
    s.v = 2; delete s.p.theme; delete s.p.urgentDays; delete s.p.soonDays;
    return s;
  }
  let S;
  try { const raw = localStorage.getItem(QKEY); S = raw ? migrate(JSON.parse(raw)) : blank(); } catch (e) { S = blank(); }
  const persist = () => { try { localStorage.setItem(QKEY, JSON.stringify(S)); } catch (e) {} AUTOFILE.schedule(); SYNC.changed(); };

  const getP = path => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), S);
  function setP(path, v) {
    const ks = path.split('.'); let o = S;
    for (let i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null || typeof o[ks[i]] !== 'object') o[ks[i]] = /^\d+$/.test(ks[i + 1]) ? [] : {}; o = o[ks[i]]; }
    o[ks[ks.length - 1]] = v;
  }
  function info(m) {
    const y = parseInt(m && m.year);
    const age = y > 1900 && y <= curYear() ? curYear() - y : null;
    return { age, sex: (m && m.sex) || '', kid: age != null ? age < 18 : !!(m && m.kid) };
  }
  function entry(group, def) {
    if (!S[group][def.id]) S[group][def.id] = { on: undefined, last: '', date: '', ...(def.cp ? { cost: def.c ?? '', cp: def.cp } : {}), f: def.f || '1|year', who: '' };
    const e = S[group][def.id];
    if (e.on === undefined) e.on = def.pre ? !!def.pre(S.p) : false;
    return e;
  }
  function refreshPre() {
    for (const [g, list] of [['log', LOG], ['ins', INS], ['sub', SUBS], ['met', METERS], ['rou', ROUT]])
      for (const d of list) if (!S.touched[`${g}.${d.id}`]) entry(g, d).on = d.pre ? !!d.pre(S.p) : false;
    if (S.log.ramonage && !S.touched['log.ramonage.f']) S.log.ramonage.f = S.p.ramonage2 ? '6|month' : '1|year';
  }
  const vList = v => VMAINT.filter(m => (!m.moto || v.type === 'moto') && (!m.car || v.type !== 'moto'));
  function vEntry(v, m) { v.m = v.m || {}; return v.m[m.id] || (v.m[m.id] = { on: !!m.on, last: '', f: m.f }); }
  const hList = m => { const a = info(m); return HEALTH.filter(h => !h.show || h.show(a)); };
  function sEntry(m, h) {
    S.san[m.rid] = S.san[m.rid] || {};
    const a = info(m);
    const e = S.san[m.rid][h.id] || (S.san[m.rid][h.id] = { auto: true, last: '', f: typeof h.f === 'function' ? h.f(a) : h.f });
    /* Tant que la case n'a pas été touchée, elle suit l'âge et le sexe renseignés */
    if (e.auto) { e.on = h.on ? !!h.on(a) : false; if (typeof h.f === 'function') e.f = h.f(a); }
    return e;
  }
  function pEntry(a, h) { S.pet[a.rid] = S.pet[a.rid] || {}; return S.pet[a.rid][h.id] || (S.pet[a.rid][h.id] = { on: true, last: '', f: h.f }); }
  function admEntry(m) { return S.adm.ppl[m.rid] || (S.adm.ppl[m.rid] = { cni: '', pass: '', permis: '', sejour: '' }); }
  const newVeh = type => ({ rid: rid(), name: '', type, mec: '', ct: '', km: '', kmYear: '', hiver: isMountain(S.p), ins: { on: true, who: '', cost: type === 'moto' ? 25 : 50, cp: 'month', date: '' }, m: {} });
  LOG.forEach(d => entry('log', d)); INS.forEach(d => entry('ins', d)); SUBS.forEach(d => entry('sub', d)); METERS.forEach(d => entry('met', d)); ROUT.forEach(d => entry('rou', d));

  /* ---------- Étapes ---------- */
  const ALL = {
    accueil: { t: 'Bienvenue', icon: 'sparkles' },
    express: { t: 'Questions express', icon: 'zap' },
    profil: { t: 'Foyer & logement', icon: 'house' },
    logement: { t: 'Entretiens maison', icon: 'wrench' },
    vehicules: { t: 'Véhicules', icon: 'car' },
    assurances: { t: 'Assurances', icon: 'shield-check' },
    abonnements: { t: 'Abonnements', icon: 'repeat' },
    compteurs: { t: 'Compteurs', icon: 'gauge' },
    admin: { t: 'Papiers & impôts', icon: 'file-text' },
    sante: { t: 'Santé & animaux', icon: 'heart-pulse' },
    garanties: { t: 'Garanties', icon: 'badge-check' },
    routines: { t: 'Routines', icon: 'list-todo' },
    autres: { t: 'Autres', icon: 'plus-circle' },
    fin: { t: 'Récapitulatif', icon: 'send' },
  };
  const steps = () => (S.mode === 'express' ? ['accueil', 'express', 'fin'] : S.mode === 'complet' ? ['accueil', 'profil', 'logement', 'vehicules', 'assurances', 'abonnements', 'compteurs', 'admin', 'sante', 'garanties', 'routines', 'autres', 'fin'] : ['accueil']);

  /* ---------- Composants ---------- */
  const head = (icon, t, sub) => `<div class="mb-5 flex items-start gap-4"><span class="grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${TONES.indigo}">${ic(icon, 'h-5 w-5')}</span><div><h2 class="text-xl font-extrabold tracking-tight">${t}</h2><p class="mt-1 text-sm muted">${sub}</p></div></div>`;
  const field = (label, input, cls = '') => `<div class="${cls}"><label class="label">${label}</label>${input}</div>`;
  const inp = (path, type = 'text', attrs = '') => `<input class="input" type="${type}" data-b="${path}" value="${esc(getP(path) ?? '')}" ${attrs} />`;
  const sel = (path, opts, rr = false) => { const v = getP(path); return `<select class="input" data-b="${path}" ${rr ? 'data-r' : ''}>${opts.map(([l, val]) => `<option value="${val}" ${String(v) === String(val) ? 'selected' : ''}>${l}</option>`).join('')}</select>`; };
  const toggle = (path, label, touch = '') => `<label class="qopt ${getP(path) ? 'on' : ''}"><input type="checkbox" class="accent-indigo-600" data-b="${path}" ${touch ? `data-touch="${touch}"` : ''} ${getP(path) ? 'checked' : ''} data-r />${label}</label>`;
  const multi = (path, opts) => { const arr = getP(path) || []; return `<div class="flex flex-wrap gap-2">${opts.map(([v, l, i]) => `<button type="button" class="qopt ${arr.includes(v) ? 'on' : ''}" data-q="multi" data-path="${path}" data-v="${v}">${i ? ic(i) : ''}${l}</button>`).join('')}</div>`; };
  const radio = (path, opts) => `<div class="flex flex-wrap gap-2">${opts.map(([v, l, i]) => `<button type="button" class="qopt ${getP(path) === v ? 'on' : ''}" data-q="radio" data-path="${path}" data-v="${v}">${i ? ic(i) : ''}${l}</button>`).join('')}</div>`;
  const tip = t => `<p class="qtip">${ic('info', 'mt-0.5 h-3.5 w-3.5 shrink-0')}<span>${t}</span></p>`;
  const card = (inner, cls = '') => `<div class="card p-5 sm:p-6 ${cls}">${inner}</div>`;
  const CP = [['€ / mois', 'month'], ['€ / an', 'year']];
  const AGO = [['Ce mois-ci', 0], ['Il y a 3 mois', 3], ['Il y a 6 mois', 6], ['Il y a 1 an', 12], ['Plus d’un an', 18], ['Je ne sais pas', '']];
  /* Date « dernière fois » + raccourcis en un clic */
  function lastField(path, label = 'Dernière fois') {
    const v = getP(path) || '';
    const future = isoOk(v) && parse(v) > today();
    return `<div class="sm:col-span-3"><label class="label">${label}</label><div class="flex flex-wrap items-center gap-2"><input class="input w-44" type="date" data-b="${path}" value="${esc(v)}" />${AGO.map(([l, m]) => `<button type="button" class="qchip" data-q="ago" data-path="${path}" data-m="${m}">${l}</button>`).join('')}</div>${future ? `<p class="mt-1 text-xs font-semibold text-amber-600 dark:text-amber-300">Cette date est dans le futur : c’est bien la dernière fois ?</p>` : ''}</div>`;
  }
  const checkHead = (path, t, note, touch = '') => `<label class="flex cursor-pointer items-start gap-3"><input type="checkbox" class="mt-1 h-4 w-4 accent-indigo-600" data-b="${path}" ${touch ? `data-touch="${touch}"` : ''} data-r ${getP(path) ? 'checked' : ''} /><span class="min-w-0"><span class="font-semibold">${t}</span>${note ? `<span class="mt-0.5 block text-xs muted">${note}</span>` : ''}</span></label>`;
  function maintRow(p, e, t, note, { touch = '', lastLabel } = {}) {
    return `<div class="qrow ${e.on ? 'on' : ''}">${checkHead(`${p}.on`, t, note, touch)}
      ${e.on ? `<div class="mt-3 grid gap-3 sm:grid-cols-3">${field('Fréquence', sel(`${p}.f`, FREQS))}${lastField(`${p}.last`, lastLabel)}</div>` : ''}</div>`;
  }
  function contractRow(group, d) {
    const e = entry(group, d), p = `${group}.${d.id}`;
    return `<div class="qrow ${e.on ? 'on' : ''}">${checkHead(`${p}.on`, d.t, d.note, p)}
      ${e.on ? `<div class="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">${field('Fournisseur / organisme', inp(`${p}.who`, 'text', 'placeholder="ex. MAIF, Free…"'))}${field('Montant', inp(`${p}.cost`, 'number', 'min="0" step="0.01"'))}${field('Période', sel(`${p}.cp`, CP))}${field('Date anniversaire / échéance', inp(`${p}.date`, 'date'))}${field('Préavis de résiliation (mois)', inp(`${p}.notice`, 'number', 'min="0" max="36" step="1" placeholder="ex. 2"'))}${field('N° de contrat', inp(`${p}.ref`, 'text', 'maxlength="60" placeholder="facultatif"'))}</div>` : ''}</div>`;
  }
  const delBtn = (path, i, label = '') => `<button type="button" class="btn btn-danger" data-q="del" data-path="${path}" data-i="${i}" title="Retirer">${ic('trash-2')}${label}</button>`;

  /* ---------- Blocs partagés (express + complet) ---------- */
  function housingBlock() {
    const p = S.p;
    return card(`<div class="space-y-5">
      <div class="grid gap-5 sm:grid-cols-2">${field('Type de logement', radio('p.type', [['appartement', 'Appartement', 'building-2'], ['maison', 'Maison', 'house']]))}${field('Statut', radio('p.statut', [['locataire', 'Locataire', 'key-round'], ['proprio', 'Propriétaire', 'landmark']]))}</div>
      <div class="grid gap-5 sm:grid-cols-2"><div>${field('Département (ex. 69, 2A)', inp('p.dept', 'text', 'maxlength="3" placeholder="ex. 38" data-r-blur'))}${isMountain(p) ? `<p class="mt-1.5 text-xs text-sky-700 dark:text-sky-300">Ton département compte des communes soumises à la Loi Montagne : pneus hiver ou chaînes du 1ᵉʳ novembre au 31 mars (vérifie l’arrêté de ta commune).</p>` : ''}</div>
      ${p.statut === 'proprio' ? `<div class="flex items-end">${toggle('p.credit', 'J’ai un crédit immobilier en cours')}</div>` : ''}</div>
      ${field('Chauffage (plusieurs choix possibles)', multi('p.chauf', CHAUF))}
      ${has(p, 'bois') || has(p, 'fioul') ? toggle('p.ramonage2', 'Mon règlement départemental impose 2 ramonages par an') : ''}
      ${field('Équipements', multi('p.equip', EQUIP))}
    </div>`);
  }
  function membersBlock() {
    return card(`<h3 class="font-bold">Membres du foyer</h3><p class="mb-4 text-xs muted">L’année de naissance et le sexe servent à proposer les bons dépistages et rappels de vaccins.</p>
      <div class="space-y-2">${S.p.members.map((m, i) => `<div class="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_8rem_9rem_auto] sm:items-end">
        <div class="col-span-2 sm:col-span-1">${field('Prénom', inp(`p.members.${i}.name`, 'text', 'placeholder="Prénom"'))}</div>
        ${field('Année de naissance', inp(`p.members.${i}.year`, 'number', `min="1900" max="${curYear()}" placeholder="ex. 1990" data-r-blur`))}
        ${field('Sexe', sel(`p.members.${i}.sex`, [['—', ''], ['Femme', 'F'], ['Homme', 'H']], true))}
        <div class="flex justify-end">${S.p.members.length > 1 ? delBtn('p.members', i) : ''}</div></div>`).join('')}</div>
      <button type="button" class="btn btn-soft mt-3" data-q="add" data-path="p.members">${ic('user-plus')}Ajouter une personne</button>`, 'mt-5');
  }
  function petsBlock() {
    return card(`<h3 class="font-bold">Animaux</h3><p class="mb-4 text-xs muted">Pour les vaccins, vermifuges et antiparasitaires.</p>
      <div class="space-y-2">${S.p.pets.map((a, i) => `<div class="flex flex-wrap items-center gap-2"><div class="min-w-[10rem] flex-1">${inp(`p.pets.${i}.name`, 'text', 'placeholder="Nom de l’animal"')}</div><div class="w-36">${sel(`p.pets.${i}.type`, [['Chat', 'chat'], ['Chien', 'chien'], ['Autre', 'autre']])}</div>${delBtn('p.pets', i)}</div>`).join('') || '<p class="text-sm muted">Aucun animal.</p>'}</div>
      <button type="button" class="btn btn-soft mt-3" data-q="add" data-path="p.pets">${ic('paw-print')}Ajouter un animal</button>`, 'mt-5');
  }

  /* ---------- Rendu des étapes ---------- */
  const R = {};
  R.accueil = () => head('clipboard-list', 'Remplis ton hub en quelques minutes', 'Réponds aux questions : le hub crée tout seul tes échéances (entretiens, contrats, papiers, santé…). Tu pourras relancer le questionnaire quand tu veux : il met à jour sans créer de doublons.') + `
    <div class="grid gap-4 md:grid-cols-2">
      <button type="button" class="card p-6 text-left transition hover:-translate-y-0.5 hover:border-indigo-400/60 ${S.mode === 'express' ? 'ring-2 ring-indigo-500/50' : ''}" data-q="mode" data-v="express">
        <span class="grid h-11 w-11 place-items-center rounded-2xl ${TONES.amber}">${ic('zap', 'h-5 w-5')}</span>
        <h3 class="mt-4 text-lg font-bold">Mode express</h3><p class="mt-1 text-sm muted">Environ 5 minutes, une seule page de questions. Les dates inconnues sont marquées « à vérifier ».</p></button>
      <button type="button" class="card p-6 text-left transition hover:-translate-y-0.5 hover:border-indigo-400/60 ${S.mode === 'complet' ? 'ring-2 ring-indigo-500/50' : ''}" data-q="mode" data-v="complet">
        <span class="grid h-11 w-11 place-items-center rounded-2xl ${TONES.indigo}">${ic('list-checks', 'h-5 w-5')}</span>
        <h3 class="mt-4 text-lg font-bold">Questionnaire complet</h3><p class="mt-1 text-sm muted">10 étapes avec les dates, montants et fournisseurs : le hub est prêt à l’emploi.</p></button>
    </div>
    ${card(`<h3 class="font-bold">Mes réponses</h3><p class="mb-4 text-xs muted">Tes réponses sont gardées dans ce navigateur. Exporte-les pour continuer sur un autre appareil.</p>
      <div class="flex flex-wrap gap-2"><button type="button" class="btn btn-soft" data-q="export">${ic('download')}Exporter mes réponses</button><button type="button" class="btn btn-soft" data-q="import">${ic('upload')}Importer des réponses</button><button type="button" class="btn btn-danger" data-q="reset">${ic('rotate-ccw')}Tout recommencer</button></div>
      <input type="file" id="q-import" accept="application/json,.json" class="hidden" />`, 'mt-5')}`;

  R.express = () => {
    const nb = t => S.veh.filter(v => (v.type === 'moto') === (t === 'moto')).length;
    const counter = (t, label, icon) => `<div>${field(label, `<div class="flex gap-2">${[0, 1, 2, 3].map(n => `<button type="button" class="qopt ${nb(t) === n ? 'on' : ''}" data-q="vcount" data-t="${t}" data-v="${n}">${n === 0 ? 'Aucune' : n}</button>`).join('')}</div>`)}</div>`;
    const chips = (group, list) => `<div class="flex flex-wrap gap-2">${list.map(d => { const e = entry(group, d); return `<button type="button" class="qopt ${e.on ? 'on' : ''}" data-q="flip" data-path="${group}.${d.id}">${e.on ? ic('check', 'h-3.5 w-3.5') : ''}${d.t}</button>`; }).join('')}</div>`;
    return head('zap', 'Questions express', 'Tout tient sur cette page. Les dates que tu ne donnes pas seront estimées et marquées « à vérifier » dans le hub.') +
      housingBlock() + membersBlock() + petsBlock() +
      card(`<h3 class="mb-4 font-bold">Véhicules</h3><div class="grid gap-5 sm:grid-cols-2">${counter('voiture', 'Voitures', 'car')}${counter('moto', 'Motos / scooters', 'bike')}</div>`, 'mt-5') +
      card(`<h3 class="mb-1 font-bold">Assurances</h3><p class="mb-4 text-xs muted">Touche pour cocher ou décocher.</p>${chips('ins', INS)}<h3 class="mb-1 mt-6 font-bold">Abonnements & contrats</h3><p class="mb-4 text-xs muted">Montants moyens utilisés : tu pourras les corriger dans le hub.</p>${chips('sub', SUBS)}<h3 class="mb-4 mt-6 font-bold">Relevés de compteurs</h3>${chips('met', METERS)}`, 'mt-5') +
      card(`<h3 class="mb-4 font-bold">Impôts</h3><div class="flex flex-wrap gap-2">${toggle('adm.impots', 'Déclaration de revenus')}${toggle('adm.avis', 'Vérifier l’avis d’impôt')}${S.p.statut === 'proprio' ? toggle('adm.fonciere', 'Taxe foncière') : ''}</div>`, 'mt-5') +
      card(`<h3 class="mb-1 font-bold">Routines</h3><p class="mb-4 text-xs muted">Les petites tâches qui reviennent : touche pour cocher ou décocher.</p>${[...new Set(ROUT.map(r => r.g))].map(g => `<p class="mb-2 mt-4 text-xs font-bold uppercase tracking-wider muted">${g}</p>${chips('rou', ROUT.filter(r => r.g === g))}`).join('')}`, 'mt-5') +
      `<div class="mt-5">${tip('Les entretiens de la maison, les suivis de santé et les entretiens des véhicules sont choisis d’après tes réponses. Passe en mode complet pour les détailler.')}</div>`;
  };

  R.profil = () => head('house', 'Ton foyer et ton logement', 'Ces réponses pré-cochent les bonnes cases dans les étapes suivantes.') + housingBlock() + membersBlock() + petsBlock();

  R.logement = () => head('wrench', 'Entretiens de la maison', 'Coche ce qui te concerne et indique la dernière fois : la prochaine date est calculée toute seule.') +
    `<div class="mb-4">${tip('Sans date, l’élément est planifié dans 2 semaines et marqué « à vérifier » dans le hub.')}</div><div class="grid gap-3">${LOG.map(d => maintRow(`log.${d.id}`, entry('log', d), d.t, d.note, { touch: `log.${d.id}` })).join('')}</div>`;

  R.vehicules = () => head('car', 'Véhicules', 'Contrôle technique, entretiens, pneus et assurance, pour chaque véhicule.') +
    `<div class="space-y-5">${S.veh.map(vehCard).join('') || card('<p class="text-sm muted">Aucun véhicule pour l’instant.</p>')}</div>
    <div class="mt-4 flex flex-wrap gap-2"><button type="button" class="btn btn-soft" data-q="add" data-path="veh" data-kind="voiture">${ic('car')}Ajouter une voiture</button><button type="button" class="btn btn-soft" data-q="add" data-path="veh" data-kind="moto">${ic('bike')}Ajouter une moto / un scooter</button></div>`;
  function vehCard(v, i) {
    const p = `veh.${i}`;
    return card(`<div class="mb-4 flex items-center justify-between gap-3"><h3 class="flex items-center gap-2 font-bold">${ic(v.type === 'moto' ? 'bike' : 'car')}${esc(v.name || (v.type === 'moto' ? 'Moto' : 'Voiture'))}</h3>${delBtn('veh', i, 'Retirer')}</div>
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        ${field('Nom (affiché dans le hub)', inp(`${p}.name`, 'text', 'placeholder="ex. Clio, Golf…"'))}
        ${field('Type', sel(`${p}.type`, [['Voiture', 'voiture'], ['Moto / scooter', 'moto']], true))}
        ${field('1ʳᵉ mise en circulation (case B)', inp(`${p}.mec`, 'date'))}
        ${field('Dernier contrôle technique', inp(`${p}.ct`, 'date'))}
        ${field('Kilométrage actuel', inp(`${p}.km`, 'number', 'min="0" step="100"'))}
        ${field('Kilomètres par an (environ)', inp(`${p}.kmYear`, 'number', 'min="0" step="500" placeholder="ex. 12000"'))}
      </div>
      <div class="mt-4 flex flex-wrap gap-2">${toggle(`${p}.hiver`, 'Je monte des pneus hiver')}${toggle(`${p}.ins.on`, 'Ajouter son assurance')}</div>
      ${v.ins && v.ins.on ? `<div class="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">${field('Assureur', inp(`${p}.ins.who`))}${field('Montant', inp(`${p}.ins.cost`, 'number', 'min="0" step="0.01"'))}${field('Période', sel(`${p}.ins.cp`, CP))}${field('Échéance annuelle', inp(`${p}.ins.date`, 'date'))}${field('Préavis de résiliation (mois)', inp(`${p}.ins.notice`, 'number', 'min="0" max="36" step="1" placeholder="ex. 2"'))}${field('N° de contrat', inp(`${p}.ins.ref`, 'text', 'maxlength="60" placeholder="facultatif"'))}</div>` : ''}
      <h4 class="mb-2 mt-5 text-sm font-bold">Entretiens</h4>
      ${+v.kmYear ? '' : `<div class="mb-3">${tip('Indique tes kilomètres par an : les entretiens tomberont à la date ou au kilométrage, au premier atteint.')}</div>`}
      <div class="grid gap-2">${vList(v).map(m => maintRow(`${p}.m.${m.id}`, vEntry(v, m), m.t, m.km ? `ou tous les ${nfInt.format(m.km)} km` : '')).join('')}</div>`);
  }

  R.assurances = () => head('shield-check', 'Assurances', 'Contrats reconduits chaque année : le hub te prévient avant la date anniversaire pour comparer ou résilier.') +
    `<div class="mb-4">${tip('L’assurance auto / moto se renseigne dans l’étape « Véhicules ». La date anniversaire figure sur ton avis d’échéance.')}</div><div class="grid gap-3">${INS.map(d => contractRow('ins', d)).join('')}</div>`;
  R.abonnements = () => head('repeat', 'Abonnements & contrats', 'Box, mobile, énergie, streaming… Le montant s’affiche sur chaque contrat.') +
    `<div class="mb-4">${tip('Sans engagement : date du prochain prélèvement. Avec engagement : date de fin d’engagement.')}</div><div class="grid gap-3">${SUBS.map(d => contractRow('sub', d)).join('')}</div>`;
  R.compteurs = () => head('gauge', 'Relevés de compteurs', 'Un rappel régulier pour relever tes index et éviter les factures estimées.') +
    `<div class="grid gap-3">${METERS.map(d => maintRow(`met.${d.id}`, entry('met', d), d.t, '', { touch: `met.${d.id}`, lastLabel: 'Dernier relevé (vide = ce mois-ci)' })).join('')}</div>`;

  R.admin = () => {
    const a = S.adm;
    return head('file-text', 'Papiers & impôts', 'Indique les dates d’expiration : le hub te prévient 2 à 4 mois avant, le temps d’obtenir un rendez-vous.') + `<div class="space-y-5">
      ${S.p.members.map((m, i) => { admEntry(m); const k = `adm.ppl.${m.rid}`; const exp = s => { const v = getP(`${k}.${s}`); return isoOk(v) && parse(v) < today() ? '<p class="mt-1 text-xs font-semibold text-red-600 dark:text-red-400">Déjà expiré</p>' : ''; };
        return card(`<h3 class="mb-4 flex items-center gap-2 font-bold">${ic('user')}${esc(m.name || 'Personne ' + (i + 1))}</h3><div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          ${field('Carte d’identité : expire le', inp(`${k}.cni`, 'date') + exp('cni'))}${field('Passeport : expire le', inp(`${k}.pass`, 'date') + exp('pass'))}${info(m).kid ? '' : field('Permis (titre) : expire le', inp(`${k}.permis`, 'date') + exp('permis'))}${field('Titre de séjour : expire le', inp(`${k}.sejour`, 'date') + exp('sejour'))}</div>`); }).join('')}
      ${tip('Les cartes d’identité délivrées à un adulte entre 2004 et 2013 sont valables 15 ans, même si la date imprimée indique 10 ans.')}
      ${card(`<h3 class="mb-1 font-bold">Cartes bancaires</h3><p class="mb-4 text-xs muted">Date d’expiration (MM/AA au recto) : pour penser à mettre à jour tes abonnements.</p>
        <div class="space-y-2">${a.cb.map((c, i) => `<div class="flex flex-wrap items-end gap-2"><div class="min-w-[10rem] flex-1">${field('Nom de la carte', inp(`adm.cb.${i}.name`, 'text', 'placeholder="ex. Visa compte joint"'))}</div><div class="w-44">${field('Expire (mois)', inp(`adm.cb.${i}.exp`, 'month'))}</div>${delBtn('adm.cb', i)}</div>`).join('') || '<p class="text-sm muted">Aucune carte renseignée.</p>'}</div>
        <button type="button" class="btn btn-soft mt-3" data-q="add" data-path="adm.cb">${ic('credit-card')}Ajouter une carte</button>`)}
      ${card(`<h3 class="mb-4 font-bold">Impôts</h3><div class="flex flex-wrap gap-2">${toggle('adm.impots', 'Déclaration de revenus')}${toggle('adm.avis', 'Vérifier l’avis d’impôt (fin août)')}${S.p.statut === 'proprio' ? toggle('adm.fonciere', 'Taxe foncière (15 octobre)') : ''}${toggle('adm.secondaire', 'Taxe d’habitation résidence secondaire')}</div>
        ${a.impots ? `<p class="mt-3 text-xs muted">${esc(taxDeadline(S.p).note)}${deptOf(S.p) ? '' : ' Renseigne ton département (étape « Foyer ») pour une date plus précise.'}</p>` : ''}`)}
    </div>`;
  };

  R.sante = () => head('heart-pulse', 'Santé & animaux', 'Les suivis proposés dépendent de l’âge et du sexe renseignés à l’étape « Foyer ».') + `<div class="space-y-5">
    ${S.p.members.map((m, i) => { const a = info(m);
      return card(`<h3 class="mb-1 flex items-center gap-2 font-bold">${ic(a.kid ? 'baby' : 'user')}${esc(m.name || 'Personne ' + (i + 1))}</h3><p class="mb-4 text-xs muted">${a.age != null ? `${a.age} ans` : 'Âge non renseigné : tous les suivis adultes sont proposés.'}</p>
        <div class="grid gap-2">${hList(m).map(h => { const p = `san.${m.rid}.${h.id}`; const e = sEntry(m, h);
          return h.special === 'dtp' ? `<div class="qrow ${e.on ? 'on' : ''}">${checkHead(`${p}.on`, h.t, h.note)}${e.on ? `<div class="mt-3 grid gap-3 sm:grid-cols-3">${lastField(`${p}.last`, 'Dernier rappel (vide = calcul selon l’âge)')}</div>` : ''}</div>`
            : maintRow(p, e, h.t, h.note, { lastLabel: 'Dernier rendez-vous' }); }).join('')}</div>`); }).join('')}
    ${S.p.pets.map((a, i) => card(`<h3 class="mb-4 flex items-center gap-2 font-bold">${ic('paw-print')}${esc(a.name || 'Animal ' + (i + 1))}</h3><div class="grid gap-2">${PET.map(h => maintRow(`pet.${a.rid}.${h.id}`, pEntry(a, h), h.t, '')).join('')}</div>`)).join('')}
  </div>`;

  R.garanties = () => head('badge-check', 'Garanties', 'Appareils encore sous garantie : le hub t’indique quand elles expirent.') + `
    <div class="mb-4">${tip('En France, la garantie légale de conformité dure 2 ans pour un produit neuf (1 an pour un produit d’occasion).')}</div>
    ${card(`<div class="space-y-3">${S.gar.map((g, i) => `<div class="qrow grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_10rem_7rem_auto] lg:items-end">
      ${field('Appareil', inp(`gar.${i}.name`, 'text', 'placeholder="ex. Lave-linge"'))}${field('Date d’achat', inp(`gar.${i}.date`, 'date'))}${field('Durée (ans)', inp(`gar.${i}.years`, 'number', 'min="1" max="10"'))}
      <div class="flex justify-end">${delBtn('gar', i)}</div></div>`).join('') || '<p class="text-sm muted">Aucune garantie renseignée.</p>'}</div>
    <div class="mt-4 flex flex-wrap gap-2">${['Lave-linge', 'Lave-vaisselle', 'Réfrigérateur', 'Four', 'Téléviseur', 'Smartphone', 'Ordinateur', 'Aspirateur'].map(n => `<button type="button" class="btn btn-soft" data-q="add" data-path="gar" data-kind="${n}">${ic('plus', 'h-3.5 w-3.5')}${n}</button>`).join('')}<button type="button" class="btn btn-soft" data-q="add" data-path="gar" data-kind="">${ic('plus', 'h-3.5 w-3.5')}Autre</button></div>`)}`;

  R.routines = () => head('list-todo', 'Routines', 'Les tâches qui reviennent chaque jour, semaine ou mois. Elles ne passent en « urgent » que le jour J, pour ne pas encombrer tes alertes.') +
    `<div class="mb-4">${tip('Laisse la date vide pour commencer demain (ou dans une semaine pour les tâches mensuelles et plus).')}</div>` +
    [...new Set(ROUT.map(r => r.g))].map(g => `<h3 class="mb-2 mt-6 text-sm font-bold uppercase tracking-wider muted">${g}</h3><div class="grid gap-2">${ROUT.filter(r => r.g === g).map(d => {
      const e = entry('rou', d), p = `rou.${d.id}`;
      return `<div class="qrow ${e.on ? 'on' : ''} py-3">${checkHead(`${p}.on`, d.t, d.note, p)}${e.on ? `<div class="mt-3 grid gap-3 sm:grid-cols-3">${field('Rythme', sel(`${p}.f`, RFREQS))}${field('Prochaine fois', inp(`${p}.date`, 'date'))}</div>` : ''}</div>`;
    }).join('')}</div>`).join('');

  R.autres = () => head('plus-circle', 'Autres échéances', 'Tout ce qui n’a pas trouvé sa place : cotisation d’association, révision du vélo, résidence secondaire…') +
    card(`<div class="space-y-3">${S.other.map((o, i) => `<div class="qrow grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_9rem_9rem_10rem_auto] lg:items-end">
      ${field('Titre', inp(`other.${i}.title`))}${field('Catégorie', sel(`other.${i}.cat`, CAT_ORDER.map(c => [CATS[c].mini, c])))}${field('Fréquence', sel(`other.${i}.f`, [['Une fois', '0|once'], ...FREQS]))}${field('Prochaine date', inp(`other.${i}.date`, 'date'))}
      <div class="flex justify-end">${delBtn('other', i)}</div></div>`).join('') || '<p class="text-sm muted">Rien pour l’instant.</p>'}</div>
    <button type="button" class="btn btn-soft mt-4" data-q="add" data-path="other">${ic('plus')}Ajouter une échéance</button>`);

  R.fin = () => {
    const items = build(), plan = mergePlan(items), warns = warnings();
    const byCat = {}; items.forEach(i => (byCat[i.cat] = byCat[i.cat] || []).push(i));
    const annual = sum(items.map(annualCost)), toCheck = items.filter(i => i.verify).length;
    const st = steps();
    return head('send', 'Récapitulatif', 'Vérifie la liste, puis envoie-la dans le hub.') + `
    <div class="mb-5 grid gap-3 sm:grid-cols-3">
      ${kpi({ icon: 'list-checks', label: 'Échéances prêtes', value: items.length, sub: `${Object.keys(byCat).length} catégories` })}
      ${kpi({ icon: 'shield-check', label: 'Assurances & abonnements', value: `${eur0(annual / 12)}<span class="text-base font-bold muted"> /mois</span>`, sub: `${eur0(annual)} par an`, tone: 'violet' })}
      ${kpi({ icon: 'calendar-search', label: 'Dates à vérifier', value: toCheck, sub: 'Estimées faute de réponse', tone: 'sky' })}
    </div>
    ${warns.length ? card(`<h3 class="mb-3 flex items-center gap-2 font-bold">${ic('triangle-alert', 'h-4 w-4 text-amber-500')}Points à contrôler</h3><ul class="space-y-2">${warns.map(w => `<li class="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-400/10 px-3 py-2 text-sm"><span>${w.msg}</span>${st.includes(w.step) ? `<button type="button" class="btn btn-ghost px-2 py-1 text-xs" data-q="goto" data-v="${w.step}">Corriger${ic('arrow-right', 'h-3.5 w-3.5')}</button>` : ''}</li>`).join('')}</ul>`, 'mb-5') : ''}
    ${card(`<h3 class="mb-1 font-bold">Envoyer dans le hub</h3>
      <p class="mb-4 text-sm muted">Mise à jour : <strong>${plan.add.length}</strong> à ajouter, <strong>${plan.upd.length}</strong> à mettre à jour, <strong>${plan.del.length}</strong> à retirer (décochés). ${plan.manual} élément${pl(plan.manual)} ajouté${pl(plan.manual)} à la main ${plan.manual > 1 ? 'restent' : 'reste'} intact${pl(plan.manual)}.</p>
      ${plan.demo.length ? `<label class="mb-4 flex items-center gap-2 text-sm"><input type="checkbox" class="h-4 w-4 accent-indigo-600" data-b="purgeDemo" data-r ${S.purgeDemo ? 'checked' : ''} />Retirer aussi les ${plan.demo.length} exemples de démonstration</label>` : ''}
      <div class="flex flex-wrap gap-2"><button type="button" class="btn btn-primary" data-q="send" data-v="update">${ic('refresh-cw')}Mettre à jour le hub</button><button type="button" class="btn btn-soft" data-q="send" data-v="replace">${ic('replace')}Tout remplacer</button></div>
      <p class="mt-3 text-xs muted">Si tu as marqué une échéance comme faite dans le hub depuis le dernier envoi, sa date est conservée.</p>`, 'mb-5')}
    <div class="space-y-4">${CAT_ORDER.filter(c => byCat[c]).map(c => card(`<h3 class="mb-3 flex items-center gap-2 font-bold">${catIcon(c, 'sm')}${CATS[c].label} <span class="text-sm font-medium muted">· ${byCat[c].length}</span></h3><div class="divide-y divide-slate-200/70 dark:divide-white/[0.06]">${byCat[c].sort(byDate).map(i => `<div class="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"><span class="min-w-0"><span class="font-semibold">${esc(i.title)}</span>${i.asset ? ` <span class="chip">${esc(i.asset)}</span>` : ''}${i.verify ? ' <span class="chip !bg-sky-500/15 !text-sky-700 dark:!text-sky-300">à vérifier</span>' : ''}</span><span class="text-xs muted">${fmtDate(i.nextDate)}${i.cost ? ' · ' + costText(i) : ''}</span></div>`).join('')}</div>`)).join('') || card('<p class="text-sm muted">Aucune échéance : reviens sur les étapes précédentes.</p>')}</div>`;
  };

  /* ---------- Génération ---------- */
  function item(o) {
    const r = normalize({ ...o, notes: o.notes || '', verify: !!o.unknown, history: o.lastDone ? [{ date: o.lastDone }] : [], createdAt: Date.now() });
    return r;
  }
  const soon = () => fmt(addDays(today(), 14));
  /* Entretien : dernière fois + période ; kmYear permet d'avancer la date selon le kilométrage */
  function fromLast(e, base, kmInfo) {
    const f = fq(e.f);
    if (!isoOk(e.last)) return item({ ...base, freq: f, nextDate: soon(), unknown: true });
    let next = addPeriod(parse(e.last), f.n, f.unit), notes = base.notes || '';
    if (kmInfo && kmInfo.km && kmInfo.perYear > 0) {
      const byKm = addDays(parse(e.last), Math.round((kmInfo.km / kmInfo.perYear) * 365.25));
      if (byKm < next) { next = byKm; notes = [notes, `Date avancée selon ${nfInt.format(kmInfo.perYear)} km/an.`].filter(Boolean).join(' '); }
    }
    return item({ ...base, notes, freq: f, nextDate: fmt(next), lastDone: e.last });
  }
  function fromContract(e, f, base) {
    const ok = isoOk(e.date);
    return item({ ...base, freq: f, nextDate: ok ? rollFwd(e.date, f.n, f.unit) : fmt(addPeriod(today(), f.n, f.unit)), cost: e.cost, costPeriod: e.cp, autoRenew: true, unknown: !ok, contract: { notice: e.notice, ref: e.ref } });
  }
  /* Prochain âge-palier → 1er juillet de l'année correspondante */
  const atAge = (m, age) => fmt(new Date(+m.year + age, 6, 1));
  function build() {
    const out = [], T = today(), p = S.p, solo = p.members.length <= 1;
    const name = m => m.name || 'Personne';
    LOG.forEach(d => { const e = S.log[d.id]; if (e && e.on) out.push(fromLast(e, { qkey: `log:${d.id}`, title: d.t, cat: 'logement', asset: 'Maison', notes: d.note })); });
    METERS.forEach(d => {
      const e = S.met[d.id]; if (!e || !e.on) return;
      const f = fq(e.f), known = isoOk(e.last);
      const next = known ? addPeriod(parse(e.last), f.n, f.unit) : addPeriod(new Date(T.getFullYear(), T.getMonth(), Math.min(T.getDate(), 28)), f.n, f.unit);
      out.push(item({ qkey: `met:${d.id}`, title: d.t, cat: 'compteur', freq: f, nextDate: fmt(next), lastDone: known ? e.last : null }));
    });
    INS.forEach(d => { const e = S.ins[d.id]; if (e && e.on) out.push(fromContract(e, { n: 1, unit: 'year' }, { qkey: `ins:${d.id}`, title: d.t + (e.who ? ` (${e.who})` : ''), cat: 'assurance', notes: d.note })); });
    SUBS.forEach(d => { const e = S.sub[d.id]; if (e && e.on) out.push(fromContract(e, fq(d.f), { qkey: `sub:${d.id}`, title: d.t + (e.who ? ` (${e.who})` : ''), cat: 'abonnement', notes: d.note })); });

    S.veh.forEach(v => {
      const asset = v.name || (v.type === 'moto' ? 'Moto' : 'Voiture'), moto = v.type === 'moto', k = `veh:${v.rid}`;
      const step = moto ? 3 : 2, first = moto ? 5 : 4;
      let ct, unk = false;
      if (isoOk(v.ct)) ct = fmt(addPeriod(parse(v.ct), step, 'year'));
      else if (isoOk(v.mec) && addPeriod(parse(v.mec), first, 'year') > T) ct = fmt(addPeriod(parse(v.mec), first, 'year'));
      else { ct = soon(); unk = true; }
      out.push(item({ qkey: `${k}:ct`, title: 'Contrôle technique', cat: 'vehicule', freq: { n: step, unit: 'year' }, nextDate: ct, asset, unknown: unk, lastDone: isoOk(v.ct) ? v.ct : null, notes: moto ? '2-roues : 1er contrôle à 5 ans, puis tous les 3 ans.' : 'Voiture : 1er contrôle à 4 ans, puis tous les 2 ans.' }));
      vList(v).forEach(m => { const e = vEntry(v, m); if (e.on) out.push(fromLast(e, { qkey: `${k}:${m.id}`, title: m.t, cat: 'vehicule', asset, km: m.km }, { km: m.km, perYear: +v.kmYear || 0 })); });
      if (v.hiver) {
        out.push(item({ qkey: `${k}:hiver`, title: 'Pose pneus hiver', cat: 'vehicule', freq: { n: 1, unit: 'year' }, nextDate: nextOn(10, 15), asset, notes: isMountain(p) ? 'Loi Montagne : pneus hiver ou chaînes du 1ᵉʳ novembre au 31 mars dans les communes concernées.' : '' }));
        out.push(item({ qkey: `${k}:ete`, title: 'Pose pneus été', cat: 'vehicule', freq: { n: 1, unit: 'year' }, nextDate: nextOn(4, 1), asset }));
      }
      if (v.ins && v.ins.on) out.push(fromContract({ cp: 'month', ...v.ins }, { n: 1, unit: 'year' }, { qkey: `${k}:ins`, title: (moto ? 'Assurance moto' : 'Assurance auto') + (v.ins.who ? ` (${v.ins.who})` : ''), cat: 'assurance', asset }));
    });

    p.members.forEach(m => {
      const a = S.adm.ppl[m.rid]; if (!a) return;
      const doc = (key, t, n, lead) => {
        if (!isoOk(a[key])) return;
        out.push(item({ qkey: `adm:${m.rid}:${key}`, title: `${t}${solo ? '' : ' — ' + name(m)}`, cat: 'admin', freq: { n, unit: 'year' }, nextDate: fmt(addPeriod(parse(a[key]), -lead, 'month')), asset: name(m), anchor: 'done', notes: `Expire le ${fmtDate(a[key])} : rappel ${lead} mois avant pour lancer le renouvellement.` }));
      };
      doc('cni', 'Renouveler carte d’identité', 10, 2); doc('pass', 'Renouveler passeport', 10, 3);
      if (!info(m).kid) doc('permis', 'Renouveler permis de conduire (titre)', 15, 2);
      doc('sejour', 'Renouveler titre de séjour', 1, 4);
    });
    S.adm.cb.forEach(c => {
      if (!/^\d{4}-\d{2}$/.test(c.exp || '')) return;
      const [y, mo] = c.exp.split('-').map(Number);
      out.push(item({ qkey: `cb:${c.rid}`, title: `Carte bancaire${c.name ? ' ' + c.name : ''} (expiration)`, cat: 'admin', freq: { n: 3, unit: 'year' }, nextDate: fmt(new Date(y, mo - 1, 1)), notes: 'Mettre à jour la carte dans les abonnements et sites marchands.' }));
    });
    if (S.adm.impots) { const t = taxDeadline(p); out.push(item({ qkey: 'adm:impots', title: 'Déclaration de revenus', cat: 'admin', freq: { n: 1, unit: 'year' }, nextDate: t.date, notes: t.note })); }
    if (S.adm.avis) out.push(item({ qkey: 'adm:avis', title: 'Vérification avis d’impôt', cat: 'admin', freq: { n: 1, unit: 'year' }, nextDate: nextOn(8, 31) }));
    if (S.adm.fonciere && p.statut === 'proprio') out.push(item({ qkey: 'adm:fonciere', title: 'Taxe foncière', cat: 'admin', freq: { n: 1, unit: 'year' }, nextDate: nextOn(10, 15) }));
    if (S.adm.secondaire) out.push(item({ qkey: 'adm:secondaire', title: 'Taxe d’habitation (résidence secondaire)', cat: 'admin', freq: { n: 1, unit: 'year' }, nextDate: nextOn(12, 15) }));

    p.members.forEach(m => {
      const a = info(m);
      hList(m).forEach(h => {
        const e = sEntry(m, h); if (!e.on) return;
        const base = { qkey: `san:${m.rid}:${h.id}`, title: h.t + (solo ? '' : ' — ' + name(m)), cat: 'sante', asset: name(m), notes: h.note };
        if (h.special === 'dtp') {
          const steps = [6, 12, 25, 45, 65, 75, 85, 95, 105];
          if (a.age == null) return out.push(item({ ...base, freq: { n: 10, unit: 'year' }, nextDate: soon(), unknown: true, anchor: 'done' }));
          const from = isoOk(e.last) ? parse(e.last).getFullYear() - +m.year + 1 : a.age;
          const nextAge = steps.find(s => s >= from) || from;
          return out.push(item({ ...base, freq: { n: nextAge >= 65 ? 10 : 20, unit: 'year' }, nextDate: atAge(m, nextAge), lastDone: isoOk(e.last) ? e.last : null, anchor: 'done' }));
        }
        if (h.special === 'mtdents' && !isoOk(e.last) && a.age != null && a.age <= 24) {
          const nextAge = Math.max(3, Math.ceil(a.age / 3) * 3);
          if (nextAge <= 24) return out.push(item({ ...base, freq: fq(e.f), nextDate: atAge(m, nextAge) }));
        }
        if (h.special === 'autumn' && !isoOk(e.last)) return out.push(item({ ...base, freq: fq(e.f), nextDate: nextOn(10, 15) }));
        out.push(fromLast(e, base));
      });
    });
    p.pets.forEach(an => PET.forEach(h => { const e = pEntry(an, h); if (e.on) out.push(fromLast(e, { qkey: `pet:${an.rid}:${h.id}`, title: `${h.t} — ${an.name || 'Animal'}`, cat: 'sante', asset: an.name || 'Animal' })); }));

    S.gar.forEach(g => {
      if (!String(g.name || '').trim() || !isoOk(g.date)) return;
      out.push(item({ qkey: `gar:${g.rid}`, title: g.name.trim(), cat: 'garantie', freq: { n: 0, unit: 'once' }, nextDate: fmt(addPeriod(parse(g.date), Math.max(1, +g.years || 2), 'year')), startDate: g.date }));
    });
    ROUT.forEach(d => {
      const e = S.rou[d.id]; if (!e || !e.on) return;
      const f = fq(e.f), short = (f.unit === 'day' || f.unit === 'week');
      out.push(item({ qkey: `rou:${d.id}`, title: d.t, cat: 'routine', freq: f, nextDate: isoOk(e.date) ? rollFwd(e.date, f.n, f.unit) : fmt(addDays(T, short ? 1 : 7)), anchor: 'due', notes: d.note }));
    });
    S.other.forEach(o => {
      if (!String(o.title || '').trim()) return;
      const ok = isoOk(o.date);
      out.push(item({ qkey: `other:${o.rid}`, title: o.title.trim(), cat: o.cat || 'logement', freq: fq(o.f || '1|year'), nextDate: ok ? o.date : soon(), unknown: !ok }));
    });
    return out.filter(Boolean);
  }

  /* ---------- Contrôles avant envoi ---------- */
  function warnings() {
    const w = [], T = today(), fut = s => isoOk(s) && parse(s) > T;
    LOG.forEach(d => { const e = S.log[d.id]; if (e && e.on && fut(e.last)) w.push({ msg: `« ${d.t} » : la dernière fois est dans le futur.`, step: 'logement' }); });
    S.veh.forEach(v => {
      const n = v.name || (v.type === 'moto' ? 'Moto' : 'Voiture');
      if (!isoOk(v.ct) && !isoOk(v.mec)) w.push({ msg: `${esc(n)} : date du dernier contrôle technique inconnue (CT estimé).`, step: 'vehicules' });
      if (fut(v.ct)) w.push({ msg: `${esc(n)} : le dernier contrôle technique est dans le futur.`, step: 'vehicules' });
      if (v.ins && v.ins.on && !+v.ins.cost) w.push({ msg: `${esc(n)} : montant de l’assurance manquant.`, step: 'vehicules' });
      vList(v).forEach(m => { const e = v.m && v.m[m.id]; if (e && e.on && fut(e.last)) w.push({ msg: `${esc(n)} · ${m.t} : la dernière fois est dans le futur.`, step: 'vehicules' }); });
    });
    [['ins', INS, 'assurances'], ['sub', SUBS, 'abonnements']].forEach(([g, list, step]) => list.forEach(d => { const e = S[g][d.id]; if (e && e.on && !+e.cost) w.push({ msg: `« ${d.t} » : montant manquant.`, step }); }));
    S.p.members.forEach((m, i) => {
      if (!String(m.name || '').trim()) w.push({ msg: `La personne n°${i + 1} n’a pas de prénom.`, step: S.mode === 'express' ? 'express' : 'profil' });
      const y = parseInt(m.year); if (m.year && !(y > 1900 && y <= curYear())) w.push({ msg: `${esc(m.name || 'Personne')} : année de naissance invalide.`, step: S.mode === 'express' ? 'express' : 'profil' });
      const a = S.adm.ppl[m.rid]; if (a) [['cni', 'carte d’identité'], ['pass', 'passeport'], ['permis', 'permis'], ['sejour', 'titre de séjour']].forEach(([k, l]) => { if (isoOk(a[k]) && parse(a[k]) < T) w.push({ msg: `${esc(m.name || 'Personne')} : ${l} déjà expiré(e).`, step: 'admin' }); });
      const s = S.san[m.rid]; if (s) hList(m).forEach(h => { if (s[h.id] && s[h.id].on && fut(s[h.id].last)) w.push({ msg: `${esc(m.name || 'Personne')} · ${h.t} : date dans le futur.`, step: 'sante' }); });
    });
    S.gar.forEach(g => { if (String(g.name || '').trim() && !isoOk(g.date)) w.push({ msg: `Garantie « ${esc(g.name)} » ignorée : date d’achat manquante.`, step: 'garanties' }); });
    return w;
  }

  /* ---------- Envoi (mise à jour sans doublon) ---------- */
  function demoItems() {
    let keys; try { keys = new Set(seed().map(i => `${i.cat}|${i.title}`)); } catch (e) { keys = new Set(); }
    return state.items.filter(i => !i.qkey && keys.has(`${i.cat}|${i.title}`));
  }
  function mergePlan(items) {
    const byKey = new Map(state.items.filter(i => i.qkey).map(i => [i.qkey, i]));
    const keys = new Set(items.map(i => i.qkey));
    const demo = demoItems();
    return {
      add: items.filter(i => !byKey.has(i.qkey)),
      upd: items.filter(i => byKey.has(i.qkey)),
      del: state.items.filter(i => i.qkey && !keys.has(i.qkey)),
      demo,
      manual: state.items.filter(i => !i.qkey && !(S.purgeDemo && demo.includes(i))).length,
    };
  }
  function mergeInto(old, g) {
    const keepDates = g.verify || (old.lastDone && (!g.lastDone || old.lastDone > g.lastDone));
    const next = { ...old, title: g.title, cat: g.cat, freq: g.freq, cost: g.cost, costPeriod: g.costPeriod, autoRenew: g.autoRenew, asset: g.asset, notes: g.notes, km: g.km, startDate: g.startDate, anchor: g.anchor, archived: g.cat === 'garantie' ? old.archived : false };
    // contrat : le questionnaire ne connaît que le préavis et le numéro ; le reste de la fiche est gardé
    if (g.contract) next.contract = { ...(old.contract || g.contract), ...(g.contract.notice ? { notice: g.contract.notice } : {}), ...(g.contract.ref ? { ref: g.contract.ref } : {}) };
    else next.contract = null;
    if (g.cost !== old.cost) {
      // le journal part de l'ancien prix : logPrice le date du jour de création s'il manquait
      const log = { prices: old.prices.slice(), cost: old.cost, createdAt: old.createdAt };
      if (g.costPeriod === old.costPeriod) { logPrice(log, g.cost); next.prices = log.prices; }
      else next.prices = g.cost ? [{ d: fmt(today()), c: g.cost }] : [];
    }
    if (!keepDates) {
      next.nextDate = g.nextDate; next.lastDone = g.lastDone; next.verify = false; next.shiftedFrom = null;
      if (g.lastDone && !old.history.some(h => h.date === g.lastDone)) next.history = [...g.history, ...old.history].slice(0, 30);
    }
    return next;
  }
  /* Reporte dans le compteur des véhicules le kilométrage et les km par an saisis au questionnaire.
     Un kilométrage plus petit que le dernier connu est ignoré (réponse ancienne). */
  function syncOdo() {
    S.veh.forEach(v => {
      const asset = v.name || (v.type === 'moto' ? 'Moto' : 'Voiture'), km = Math.round(+v.km) || 0, perYear = Math.round(+v.kmYear) || 0;
      const known = odoOf(asset);
      if (km > 0 && (!known || km > known.km)) state.odo[asset] = { km, date: fmt(today()) };
      else if (!state.odo[asset] && known && perYear > 0) state.odo[asset] = { km: known.km, date: known.date };
      const o = state.odo[asset]; if (!o) return;
      if (perYear > 0) o.perYear = perYear; else delete o.perYear;
    });
  }
  async function send(mode) {
    const items = build();
    if (!items.length) return toast('Aucune échéance à envoyer', 'Coche au moins un élément dans le questionnaire.', null, 'warn');
    const before = state.items.map(i => structuredClone(i)), odoBefore = structuredClone(state.odo);
    if (mode === 'replace') {
      if (state.items.length && !(await askConfirm({ title: 'Tout remplacer ?', text: `Les ${state.items.length} éléments actuels du hub (y compris ceux ajoutés à la main) seront remplacés par ${items.length} éléments issus du questionnaire.`, ok: 'Tout remplacer', danger: true }))) return;
      keepBackup('avant l’envoi du questionnaire');
      state.items = items;
    } else {
      const plan = mergePlan(items);
      const byKey = new Map(state.items.filter(i => i.qkey).map(i => [i.qkey, i]));
      const gone = new Set([...plan.del, ...(S.purgeDemo ? plan.demo : [])]);
      if (plan.del.length && !(await askConfirm({ title: 'Mettre à jour le hub ?', text: `${plan.add.length} ajout${pl(plan.add.length)}, ${plan.upd.length} mise${pl(plan.upd.length)} à jour et ${plan.del.length} élément${pl(plan.del.length)} retiré${pl(plan.del.length)} (décoché${pl(plan.del.length)} dans le questionnaire).`, ok: 'Mettre à jour' }))) return;
      keepBackup('avant l’envoi du questionnaire');
      const updated = new Map(plan.upd.map(g => [g.qkey, mergeInto(byKey.get(g.qkey), g)]));
      state.items = [...state.items.filter(i => !gone.has(i)).map(i => (i.qkey && updated.has(i.qkey) ? updated.get(i.qkey) : i)), ...plan.add];
    }
    state.settings.qDone = true;
    syncOdo();
    rollAuto(); save(); persist();
    nav('overview');
    toast('Hub mis à jour', `${items.length} échéance${pl(items.length)} issues du questionnaire.`, () => { state.items = before; state.odo = odoBefore; save(); renderAll(); });
  }

  /* ---------- Rendu ---------- */
  function view() {
    const st = steps();
    if (!st.includes(st[S.step])) S.step = 0;
    S.step = Math.min(S.step, st.length - 1);
    const cur = st[S.step];
    const n = S.mode ? build().length : 0;
    const bar = `<div class="mb-5 space-y-3"><div class="h-1.5 overflow-hidden rounded-full bg-slate-900/5 dark:bg-white/[0.06]"><div class="h-full rounded-full bg-indigo-500 transition-all" style="width:${((S.step + 1) / st.length) * 100}%"></div></div>
      <div class="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">${st.map((k, i) => `<button type="button" class="fchip ${i === S.step ? 'on' : ''}" data-q="go" data-v="${i}">${ic(i < S.step ? 'check' : ALL[k].icon, 'h-3.5 w-3.5')}${ALL[k].t}</button>`).join('')}</div></div>`;
    const navBtns = st.length > 1 ? `<div class="mt-6 flex items-center justify-between gap-3"><button type="button" class="btn btn-soft" data-q="go" data-v="${S.step - 1}" style="visibility:${S.step ? 'visible' : 'hidden'}">${ic('arrow-left')}Précédent</button><span id="q-count" class="text-xs muted">${n} échéance${pl(n)} prête${pl(n)}</span><button type="button" class="btn btn-primary" data-q="go" data-v="${S.step + 1}" style="visibility:${S.step < st.length - 1 ? 'visible' : 'hidden'}">${S.step === st.length - 2 ? 'Voir le récapitulatif' : 'Suivant'}${ic('arrow-right')}</button></div>` : '';
    persist();
    return `<div id="qz" class="mx-auto max-w-5xl">${bar}${R[cur]()}${navBtns}</div>`;
  }
  const rerender = top => { renderView(); if (top) fEl('main').scrollTo({ top: 0, behavior: 'smooth' }); };
  const go = i => { S.step = Math.max(0, Math.min(steps().length - 1, i)); rerender(true); };
  const updCount = () => { const c = fEl('q-count'); if (c) { const n = build().length; c.textContent = `${n} échéance${pl(n)} prête${pl(n)}`; } };

  function onInput(e) {
    const el = e.target.closest('#qz [data-b]'); if (!el) return;
    setP(el.dataset.b, el.type === 'checkbox' ? el.checked : el.value);
    if (el.dataset.touch) S.touched[el.dataset.touch] = true;
    if (el.dataset.b === 'log.ramonage.f') S.touched['log.ramonage.f'] = true;
    const sp = el.dataset.b.split('.');
    if (sp[0] === 'san' && S.san[sp[1]] && S.san[sp[1]][sp[2]] && (sp[3] === 'on' || sp[3] === 'f')) S.san[sp[1]][sp[2]].auto = false;
    if (el.dataset.b.startsWith('p.')) refreshPre();
    if (el.hasAttribute('data-r')) rerender(); else { persist(); updCount(); }
  }
  function onChange(e) {
    const el = e.target;
    if (el.id === 'q-import') { const f = el.files[0]; el.value = ''; if (f) importAnswers(f); return; }
    if (el.closest('#qz') && el.hasAttribute('data-r-blur')) rerender();
  }
  function onClick(e) {
    const t = e.target.closest('#qz [data-q]'); if (!t) return;
    const a = t.dataset.q, path = t.dataset.path, v = t.dataset.v;
    if (a === 'go') return go(+v);
    if (a === 'goto') return go(steps().indexOf(v));
    if (a === 'mode') { S.mode = v; S.step = 1; return rerender(true); }
    if (a === 'multi') { const arr = getP(path) || []; setP(path, arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v]); refreshPre(); return rerender(); }
    if (a === 'radio') { setP(path, v); refreshPre(); return rerender(); }
    if (a === 'flip') { const e2 = getP(path); e2.on = !e2.on; S.touched[path] = true; return rerender(); }
    if (a === 'ago') { const m = t.dataset.m; setP(path, m === '' ? '' : fmt(addPeriod(today(), -(+m), 'month'))); return rerender(); }
    if (a === 'vcount') {
      const moto = t.dataset.t === 'moto', want = +v;
      const mine = S.veh.filter(x => (x.type === 'moto') === moto);
      if (mine.length > want) { const drop = new Set(mine.slice(want)); S.veh = S.veh.filter(x => !drop.has(x)); }
      else for (let i = mine.length; i < want; i++) { const nv = newVeh(moto ? 'moto' : 'voiture'); nv.name = moto ? `Moto${want > 1 ? ' ' + (i + 1) : ''}` : `Voiture${want > 1 ? ' ' + (i + 1) : ''}`; S.veh.push(nv); }
      return rerender();
    }
    if (a === 'add') {
      const kind = t.dataset.kind;
      const row = { 'p.members': () => ({ rid: rid(), name: '', year: '', sex: '' }), 'p.pets': () => ({ rid: rid(), name: '', type: 'chat' }), 'adm.cb': () => ({ rid: rid(), name: '', exp: '' }), veh: () => newVeh(kind || 'voiture'), gar: () => ({ rid: rid(), name: kind || '', date: '', years: 2 }), other: () => ({ rid: rid(), title: '', cat: 'logement', f: '1|year', date: '' }) }[path];
      setP(path, [...(getP(path) || []), row()]); refreshPre(); return rerender();
    }
    if (a === 'del') { const arr = getP(path) || []; arr.splice(+t.dataset.i, 1); refreshPre(); return rerender(); }
    if (a === 'send') return send(v);
    if (a === 'export') return download(`life-home-hub-reponses-${fmt(today())}.json`, JSON.stringify({ app: 'life-home-hub-questionnaire', version: 2, answers: S }, null, 2), 'application/json');
    if (a === 'import') return fEl('q-import').click();
    if (a === 'reset') return (async () => { if (await askConfirm({ title: 'Recommencer le questionnaire ?', text: 'Toutes tes réponses seront effacées. Le contenu du hub n’est pas modifié.', ok: 'Recommencer', danger: true })) { keepBackup('avant la remise à zéro du questionnaire'); S = blank(); LOG.forEach(d => entry('log', d)); INS.forEach(d => entry('ins', d)); SUBS.forEach(d => entry('sub', d)); METERS.forEach(d => entry('met', d)); ROUT.forEach(d => entry('rou', d)); rerender(true); } })();
  }
  async function importAnswers(file) {
    try {
      const d = JSON.parse(await file.text());
      const ans = d && (d.answers || d.questionnaire);
      if (!ans || typeof ans !== 'object' || !ans.p) throw new Error('format');
      restore(ans); rerender(true);
      toast('Réponses importées', 'Tu peux reprendre là où tu en étais.');
    } catch (e) { toast('Import impossible', 'Ce fichier ne contient pas de réponses au questionnaire.', null, 'danger'); }
  }
  function restore(ans, write = true) { S = migrate(ans); LOG.forEach(d => entry('log', d)); INS.forEach(d => entry('ins', d)); SUBS.forEach(d => entry('sub', d)); METERS.forEach(d => entry('met', d)); ROUT.forEach(d => entry('rou', d)); if (write) persist(); }
  document.addEventListener('input', onInput);
  document.addEventListener('change', onChange);
  document.addEventListener('click', onClick);
  return { view, answers: () => S, restore, build, key: QKEY, demoItems, mergeInto, syncOdo };
})();
