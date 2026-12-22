/* Life & Home Hub : Outils, Configuration, Modèle, Libellés, Anciens exemples. Chargé par life-home-hub.html, dans l'ordre des fichiers js/. */
'use strict';

/* ============================================================
   Outils
   ============================================================ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const fEl = id => document.getElementById(id);
const DAY = 864e5;
const STORE_KEY = 'lifehomehub.v1';
const CLEAN_KEY = 'lifehomehub.sansexemples.v1'; // exemples déjà retirés de ce navigateur
const BACKUP_KEY = 'lifehomehub.backup.v1', BACKUP_MAX = 3;
const EXPORT_EVERY = 30, EXPORT_SNOOZE = 7; // rappel d'export : délai et report, en jours
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const sum = a => a.reduce((x, y) => x + (+y || 0), 0);
const pl = n => (n > 1 ? 's' : '');
const cap = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const uid = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
/* Un identifiant lu dans un fichier ou dans le dépôt finit dans la page : lettres, chiffres, tirets, rien d'autre */
const cleanId = id => String(id ?? '').replace(/[^\w-]/g, '').slice(0, 80) || uid();
const hexA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };

/* Dates (toujours en heure locale, format AAAA-MM-JJ) */
const pad = n => String(n).padStart(2, '0');
const fmt = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = s => { if (!s) return null; const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const addDays = (d, n) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };
function addPeriod(d, n, unit) {
  const r = new Date(d);
  if (unit === 'day') r.setDate(r.getDate() + n);
  else if (unit === 'week') r.setDate(r.getDate() + 7 * n);
  else if (unit === 'month' || unit === 'year') {
    const months = unit === 'year' ? 12 * n : n, day = r.getDate();
    r.setDate(1); r.setMonth(r.getMonth() + months);
    r.setDate(Math.min(day, new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate()));
  }
  return r;
}
const daysBetween = (a, b) => Math.round((b - a) / DAY);
const daysUntil = s => daysBetween(today(), parse(s));

/* Formats */
const dfShort = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
const dfLong = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const dfDayLong = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const dfMonth = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });
const dfWeekday = new Intl.DateTimeFormat('fr-FR', { weekday: 'long' });
/* Écran large : l'accueil passe en sept colonnes (ui.wide force la réponse, pour les tests) */
const isWide = () => ui.wide ?? window.matchMedia('(min-width: 1280px)').matches;
const dfMonthOnly = new Intl.DateTimeFormat('fr-FR', { month: 'long' });
const dfStamp = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
const nfInt = new Intl.NumberFormat('fr-FR');
const nfE0 = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const nfE2 = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtDate = s => (s ? dfShort.format(parse(s)) : '—');
const hourText = t => (t ? t.replace(/^0/, '').replace(':', ' h ').replace(/ 00$/, '') : ''); // « 14 h 30 », « 9 h »
const fmtWhen = it => fmtDate(it.nextDate) + (it.time ? ` à ${hourText(it.time)}` : '');
const eur = v => { const r = Math.round((+v || 0) * 100) / 100; return Number.isInteger(r) ? nfE0.format(r) : nfE2.format(r); };
const eur0 = v => nfE0.format(Math.round(+v || 0));

/* ============================================================
   Configuration
   ============================================================ */
const CATS = {
  vehicule:   { label: 'Véhicules & transports', short: 'Véhicules',    mini: 'Véhicule',   icon: 'car',          light: '#0284c7', dark: '#38bdf8', anchor: 'done' },
  assurance:  { label: 'Assurances',             short: 'Assurances',   mini: 'Assurance',  icon: 'shield-check', light: '#7c3aed', dark: '#a78bfa', anchor: 'due', recurring: true },
  abonnement: { label: 'Abonnements',            short: 'Abonnements',  mini: 'Abonnement', icon: 'repeat',       light: '#4f46e5', dark: '#818cf8', anchor: 'due', recurring: true },
  compteur:   { label: 'Relevés de compteurs',   short: 'Relevés',      mini: 'Relevé',     icon: 'gauge',        light: '#0d9488', dark: '#2dd4bf', anchor: 'due' },
  logement:   { label: 'Logement & entretien',   short: 'Logement',     mini: 'Logement',   icon: 'house',        light: '#c026d3', dark: '#e879f9', anchor: 'done' },
  garantie:   { label: 'Garanties',              short: 'Garanties',    mini: 'Garantie',   icon: 'badge-check',  light: '#475569', dark: '#94a3b8', anchor: 'due' },
  admin:      { label: 'Administratif & impôts', short: 'Administratif', mini: 'Admin',     icon: 'file-text',    light: '#8a6a3b', dark: '#e2c08d', anchor: 'due' },
  sante:      { label: 'Santé',                  short: 'Santé',        mini: 'Santé',      icon: 'heart-pulse',  light: '#e11d48', dark: '#fb7185', anchor: 'done' },
  routine:    { label: 'Routines & tâches',      short: 'Routines',     mini: 'Routine',    icon: 'list-todo',    light: '#65a30d', dark: '#a3e635', anchor: 'due' },
};
const CAT_ORDER = Object.keys(CATS);

const STATUS = {
  late:    { label: 'En retard', pill: 'bg-red-500/15 text-red-700 ring-red-500/30 dark:text-red-400',               dot: 'bg-red-500',     bar: '#ef4444' },
  urgent:  { label: 'Urgent',    pill: 'bg-orange-500/15 text-orange-700 ring-orange-500/30 dark:text-orange-400',   dot: 'bg-orange-500',  bar: '#f97316' },
  soon:    { label: 'Bientôt',   pill: 'bg-amber-400/15 text-amber-800 ring-amber-500/30 dark:text-amber-300',       dot: 'bg-amber-400',   bar: '#f59e0b' },
  ok:      { label: 'À jour',    pill: 'bg-emerald-500/15 text-emerald-700 ring-emerald-500/30 dark:text-emerald-400', dot: 'bg-emerald-500', bar: '#10b981' },
  active:  { label: 'Actif',     pill: 'bg-violet-500/15 text-violet-700 ring-violet-500/30 dark:text-violet-300',   dot: 'bg-violet-500',  bar: '#8b5cf6' },
  done:    { label: 'Terminé',   pill: 'bg-slate-500/15 text-slate-600 ring-slate-500/30 dark:text-slate-400',       dot: 'bg-slate-400',   bar: '#94a3b8' },
  expired: { label: 'Expirée',   pill: 'bg-slate-500/15 text-slate-600 ring-slate-500/30 dark:text-slate-400',       dot: 'bg-slate-400',   bar: '#94a3b8' },
};
const REL_CLS = { late: 'font-semibold text-red-600 dark:text-red-400', urgent: 'font-semibold text-orange-700 dark:text-orange-400', soon: 'font-medium text-amber-700 dark:text-amber-300' };
const TONES = {
  indigo: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300',
  violet: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
  red: 'bg-red-500/15 text-red-700 dark:text-red-400',
  orange: 'bg-orange-500/15 text-orange-700 dark:text-orange-400',
  amber: 'bg-amber-400/15 text-amber-800 dark:text-amber-300',
  emerald: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  teal: 'bg-teal-500/15 text-teal-700 dark:text-teal-300',
  sky: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
};

const VIEWS = {
  semaine:   { label: 'Aujourd’hui',              icon: 'house',            sub: 'Ta journée, ta semaine et la suite' },
  bilan:     { label: 'Bilan',                    icon: 'sparkles',         sub: 'La semaine en un coup d’œil' },
  all:       { label: 'Toutes les échéances', tab: 'Toutes',     icon: 'list-checks',      sub: 'Recherche, filtre et valide tes tâches' },
  questionnaire: { label: 'Questionnaire', icon: 'clipboard-list', sub: 'Pré-remplis ton hub en répondant à quelques questions' },
  timeline:  { label: 'Calendrier annuel', tab: 'Année',        icon: 'calendar-range',   sub: 'Ce qui t’attend sur les 12 prochains mois' },
  vehicules: { label: 'Véhicules', tab: 'Véhicules',                icon: 'car',              sub: 'Contrôles, entretiens, pneus et papiers par véhicule', cats: ['vehicule'] },
  urgence:   { label: 'En cas de pépin',          icon: 'siren',            sub: 'Urgences, assistance des contrats et contacts utiles en un appui' },
  contrats:  { label: 'Assurances & abonnements', tab: 'Contrats', icon: 'shield-check',     sub: 'Contrats actifs, reconductions et relevés de compteurs', cats: ['assurance', 'abonnement', 'compteur'] },
  logement:  { label: 'Logement & équipements', tab: 'Logement',   icon: 'house',            sub: 'Entretiens obligatoires, remplacements et garanties', cats: ['logement', 'garantie'] },
  admin:     { label: 'Administratif & santé', tab: 'Papiers & santé',    icon: 'file-text',        sub: 'Papiers d’identité, impôts, cartes et rendez-vous médicaux', cats: ['admin', 'sante'] },
  routines:  { label: 'Routines',                 icon: 'list-todo',        sub: 'Tâches du quotidien, de la semaine, du mois…', cats: ['routine'] },
  loisirs:   { label: 'Loisirs & proches', tab: 'Proches',        icon: 'users',            sub: 'Amis, famille, sorties et idées d’activités', life: true },
  courses:   { label: 'Courses',                  icon: 'shopping-cart',    sub: 'Ta liste, rangée par rayon', life: true },
  habitudes: { label: 'Habitudes',                icon: 'flame',            sub: 'Un appui par jour, et la série s’allonge', life: true },
  sport:     { label: 'Sport',                    icon: 'dumbbell',         sub: 'Séance guidée, programme, charges et progrès', life: true },
  forme:     { label: 'Repas & forme',            icon: 'salad',            sub: 'Menus, compléments, poids et bonnes habitudes', life: true },
  projets:   { label: 'Projets & voyages', tab: 'Projets',        icon: 'rocket',           sub: 'Projets de l’année, démarches et voyages, étape par étape', life: true },
  minitaku:  { label: 'Minitaku',                 icon: 'store',            sub: 'Salons, préparatifs, choses à faire et idées', life: true },
  carnet:    { label: 'Carnet',                   icon: 'notebook-pen',     sub: 'Infos utiles et notes libres', life: true },
  settings:  { label: 'Paramètres',               icon: 'settings',         sub: 'Apparence, alertes, sauvegarde et export' },
};

/* Modèles proposés dans l'ajout rapide : t = titre, f = [n, unité] ; contrats seulement : c = prix, cp = période du prix */
const TEMPLATES = {
  vehicule: [
    { t: 'Contrôle technique', f: [2, 'year'] },
    { t: 'Vidange + filtre à huile', f: [1, 'year'], km: 15000 },
    { t: 'Révision constructeur', f: [1, 'year'], km: 20000 },
    { t: 'Pose pneus hiver', f: [1, 'year'] },
    { t: 'Pose pneus été', f: [1, 'year'] },
    { t: 'Bougies d’allumage', f: [2, 'year'], km: 60000 },
    { t: 'Liquide de frein', f: [2, 'year'] },
    { t: 'Filtre habitacle', f: [1, 'year'] },
    { t: 'Courroie de distribution', f: [5, 'year'], km: 120000 },
    { t: 'Permis de conduire (titre)', f: [15, 'year'], anchor: 'done' },
  ],
  assurance: [
    { t: 'Assurance habitation', f: [1, 'year'], c: 20, cp: 'month', auto: true },
    { t: 'Assurance auto', f: [1, 'year'], c: 50, cp: 'month', auto: true },
    { t: 'Assurance moto', f: [1, 'year'], c: 25, cp: 'month', auto: true },
    { t: 'Mutuelle santé', f: [1, 'year'], c: 60, cp: 'month', auto: true },
    { t: 'Prévoyance', f: [1, 'year'], c: 20, cp: 'month', auto: true },
    { t: 'Protection juridique', f: [1, 'year'], c: 8, cp: 'month', auto: true },
    { t: 'Assurance emprunteur', f: [1, 'year'], c: 30, cp: 'month', auto: true },
    { t: 'Garantie accidents de la vie', f: [1, 'year'], c: 12, cp: 'month', auto: true },
  ],
  abonnement: [
    { t: 'Box internet', f: [1, 'year'], c: 35, cp: 'month', auto: true },
    { t: 'Forfait mobile', f: [1, 'year'], c: 15, cp: 'month', auto: true },
    { t: 'Streaming vidéo', f: [1, 'month'], c: 13.49, cp: 'month', auto: true },
    { t: 'Streaming musical', f: [1, 'month'], c: 10.99, cp: 'month', auto: true },
    { t: 'Stockage cloud', f: [1, 'year'], c: 29.99, cp: 'year', auto: true },
    { t: 'Salle de sport', f: [1, 'year'], c: 35, cp: 'month', auto: true },
    { t: 'Presse / magazine', f: [1, 'year'], c: 9.99, cp: 'month', auto: true },
  ],
  compteur: [
    { t: 'Relevé compteur électricité', f: [1, 'month'] },
    { t: 'Relevé compteur gaz', f: [1, 'month'] },
    { t: 'Relevé compteur eau', f: [6, 'month'] },
  ],
  logement: [
    { t: 'Ramonage cheminée / poêle', f: [1, 'year'] },
    { t: 'Entretien chaudière', f: [1, 'year'] },
    { t: 'Entretien pompe à chaleur', f: [2, 'year'] },
    { t: 'Purge des radiateurs', f: [1, 'year'] },
    { t: 'Nettoyage VMC', f: [6, 'month'] },
    { t: 'Vidange fosse septique', f: [4, 'year'] },
    { t: 'Sel adoucisseur', f: [2, 'month'] },
    { t: 'Filtres à eau', f: [3, 'month'] },
    { t: 'Piles détecteurs de fumée', f: [1, 'year'] },
    { t: 'Cartouches d’encre', f: [6, 'month'] },
    { t: 'Nettoyage gouttières', f: [1, 'year'] },
    { t: 'Entretien climatisation', f: [1, 'year'] },
  ],
  garantie: [
    { t: 'Garantie électroménager', f: [0, 'once'] },
    { t: 'Garantie high-tech', f: [0, 'once'] },
    { t: 'Extension de garantie', f: [0, 'once'] },
  ],
  admin: [
    { t: 'Carte d’identité', f: [10, 'year'], anchor: 'done' },
    { t: 'Passeport', f: [10, 'year'], anchor: 'done' },
    { t: 'Déclaration de revenus', f: [1, 'year'] },
    { t: 'Taxe foncière', f: [1, 'year'] },
    { t: 'Carte bancaire (expiration)', f: [3, 'year'] },
    { t: 'Vérification avis d’impôt', f: [1, 'year'] },
  ],
  routine: [
    { t: 'Sortir les poubelles', f: [1, 'week'] },
    { t: 'Sortir le tri sélectif', f: [1, 'week'] },
    { t: 'Ménage / aspirateur', f: [1, 'week'] },
    { t: 'Changer les draps', f: [2, 'week'] },
    { t: 'Vérifier ses comptes bancaires', f: [1, 'week'] },
    { t: 'Arroser les plantes', f: [1, 'week'] },
    { t: 'Prendre ses médicaments', f: [1, 'day'] },
    { t: 'Détartrer bouilloire / cafetière', f: [1, 'month'] },
    { t: 'Nettoyer le frigo', f: [3, 'month'] },
    { t: 'Laver les vitres', f: [6, 'month'] },
    { t: 'Vérifier la trousse à pharmacie', f: [6, 'month'] },
  ],
  sante: [
    { t: 'Dentiste (contrôle)', f: [1, 'year'] },
    { t: 'Ophtalmologiste', f: [2, 'year'] },
    { t: 'Bilan sanguin', f: [1, 'year'] },
    { t: 'Renouvellement ordonnance', f: [3, 'month'] },
    { t: 'Médecin généraliste (bilan)', f: [1, 'year'] },
    { t: 'Dermatologue', f: [1, 'year'] },
    { t: 'Vaccin grippe', f: [1, 'year'] },
  ],
};
const FREQ_PRESETS = [['Une fois', 0, 'once'], ['Quotidien', 1, 'day'], ['Hebdo', 1, 'week'], ['Mensuel', 1, 'month'], ['Trimestriel', 3, 'month'], ['Semestriel', 6, 'month'], ['Annuel', 1, 'year'], ['2 ans', 2, 'year'], ['5 ans', 5, 'year'], ['10 ans', 10, 'year']];
const DATE_CHIPS = [['Aujourd’hui', '0'], ['+1 mois', '1m'], ['+3 mois', '3m'], ['+6 mois', '6m'], ['+1 an', '1y'], ['Je viens de le faire', 'done']];
/* Habillage : couleurs (« clair » ou un des trois sombres) et façon d'afficher l'accueil ; chaque appareil a les siens */
const LOOKS = { nuit: ['Nuit', 'moon', 'Bleu nuit, celui d’origine', '#0b0d17'], clair: ['Clair', 'sun', 'Pour le plein jour', '#f4f5fb'], noir: ['Noir profond', 'circle', 'Économise la batterie', '#000000'], foret: ['Forêt', 'trees', 'Vert sombre, plus doux', '#0f1813'] };
const HOMES = { liste: ['Aujourd’hui', 'house', 'Ta journée, ta semaine et la suite'], agenda: ['Agenda', 'calendar-days', 'Jour par jour'], focus: ['Une à la fois', 'target', 'La plus pressée en grand'] };
const DEFAULT_SETTINGS = { theme: 'dark', look: 'nuit', home: 'liste', blocs: { ordre: [], off: [] }, collapsed: false, listMode: 'cards', urgentDays: 7, soonDays: 30, qDone: false, qLater: false, since: 0, lastExport: 0, exportSnooze: 0, notify: false, lastNotify: '' };

/* ============================================================
   Modèle
   ============================================================ */
/* Une ligne d'historique : date, relevé de compteur (value), kilométrage du véhicule (km) */
const numOrNull = v => (v === null || v === undefined || v === '' || !Number.isFinite(+v) ? null : +v);
function normHist(h) {
  const o = { date: h.date };
  const v = numOrNull(h.value), k = numOrNull(h.km);
  if (v !== null && v >= 0) o.value = v;
  if (k !== null && k > 0) o.km = Math.round(k);
  return o;
}
/* Contrat (assurances et abonnements) : préavis en mois, fin d'engagement, références et contacts */
const isContract = cat => cat === 'assurance' || cat === 'abonnement';
function normContract(c) {
  c = c && typeof c === 'object' ? c : {};
  const t = (v, n) => String(v || '').trim().slice(0, n);
  let url = t(c.url, 300);
  // seuls les liens web sont gardés : un lien importé ne doit jamais pouvoir lancer autre chose
  if (url && !/^https?:\/\//i.test(url)) url = /^[\w-]+(\.[\w-]+)+([/?#]\S*)?$/.test(url) ? 'https://' + url : '';
  return { notice: Math.max(0, Math.min(36, parseInt(c.notice) || 0)), commitEnd: ISO.test(c.commitEnd || '') ? c.commitEnd : null, ref: t(c.ref, 60), client: t(c.client, 60), phone: t(c.phone, 30), url };
}
/* Pièces jointes : seulement la description ; le fichier lui-même est dans le dépôt de données (p = son chemin) */
const normFiles = a => (Array.isArray(a) ? a : []).filter(f => f && f.id && /^pieces\/[\w-]+\/[\w.-]+$/.test(f.p || '') && !f.p.includes('..')).map(f => ({ id: cleanId(f.id), name: String(f.name || 'fichier').slice(0, 120), size: +f.size || 0, d: ISO.test(f.d || '') ? f.d : '', p: f.p })).slice(0, 20);
function normalize(r) {
  if (!r || typeof r !== 'object' || !String(r.title || '').trim()) return null;
  const cat = CATS[r.cat] ? r.cat : 'logement';
  let unit = r.freq && r.freq.unit;
  if (!['day', 'week', 'month', 'year', 'once'].includes(unit)) unit = 'year';
  const n = unit === 'once' ? 0 : Math.max(1, Math.min(99, parseInt(r.freq && r.freq.n) || 1));
  return {
    id: cleanId(r.id),
    title: String(r.title).trim().slice(0, 120),
    cat,
    freq: { n, unit },
    nextDate: ISO.test(r.nextDate) ? r.nextDate : fmt(today()),
    time: /^([01]\d|2[0-3]):[0-5]\d$/.test(r.time || '') ? r.time : '', // heure du rendez-vous (facultative)
    cost: isContract(cat) ? Math.max(0, +r.cost || 0) : 0, // prix : assurances et abonnements seulement
    costPeriod: unit === 'once' ? 'occurrence' : (['occurrence', 'month', 'year'].includes(r.costPeriod) ? r.costPeriod : 'occurrence'),
    anchor: r.anchor === 'due' || r.anchor === 'done' ? r.anchor : CATS[cat].anchor,
    autoRenew: !!r.autoRenew && unit !== 'once',
    asset: String(r.asset || '').trim().slice(0, 60),
    notes: String(r.notes || '').slice(0, 1000),
    km: cat === 'vehicule' ? (parseInt(r.km) || null) : null,
    startDate: ISO.test(r.startDate || '') ? r.startDate : null,
    lastDone: ISO.test(r.lastDone || '') ? r.lastDone : null,
    shiftedFrom: ISO.test(r.shiftedFrom || '') ? r.shiftedFrom : null,
    history: Array.isArray(r.history) ? r.history.filter(h => h && ISO.test(h.date)).map(normHist).slice(0, 30) : [],
    prices: isContract(cat) && Array.isArray(r.prices) ? r.prices.filter(p => p && ISO.test(p.d) && Number.isFinite(+p.c) && +p.c >= 0).map(p => ({ d: p.d, c: +p.c })).slice(-20) : [],
    archived: !!r.archived,
    contract: isContract(cat) ? normContract(r.contract) : null,
    files: normFiles(r.files),
    qkey: String(r.qkey || '').slice(0, 80),
    verify: !!r.verify && !r.archived,
    createdAt: +r.createdAt || Date.now(),
  };
}

const perYear = f => (!f || f.unit === 'once' ? 0 : ({ day: 365, week: 52, month: 12, year: 1 }[f.unit] / Math.max(1, f.n)));
const periodDays = f => (f.unit === 'once' ? Infinity : ({ day: 1, week: 7, month: 30.44, year: 365.25 }[f.unit] * f.n));
function annualCost(it) {
  if (it.archived || it.freq.unit === 'once') return 0;
  const c = +it.cost || 0;
  if (it.costPeriod === 'month') return c * 12;
  if (it.costPeriod === 'year') return c;
  return c * perYear(it.freq);
}
/* Abonnement à prélèvement automatique et court (ex. mensuel) : jamais en alerte */
const isQuietRenewal = it => it.autoRenew && periodDays(it.freq) < 90;
const isReminder = it => !isQuietRenewal(it);

/* Résiliation : dernier jour (by) pour résilier avant le terme visé (term). Le terme est la fin d'engagement
   tant qu'on peut encore la tenir, sinon la première reconduction dont le préavis n'est pas dépassé.
   missed : la prochaine reconduction ne peut plus être évitée. watch : mérite un rappel (pas les petits
   abonnements mensuels sans engagement, résiliables en permanence). alert : la date limite approche. */
function cancelInfo(it) {
  const c = it.contract;
  if (!c || it.archived || it.freq.unit === 'once' || (!c.notice && !c.commitEnd)) return null;
  const T = fmt(today()), by = t => fmt(addPeriod(parse(t), -c.notice, 'month'));
  const committed = !!c.commitEnd && c.commitEnd >= T;
  let term = it.nextDate, g = 0;
  if (committed && by(c.commitEnd) >= T) term = c.commitEnd;
  else while ((by(term) < T || (committed && term < c.commitEnd)) && g++ < 500) term = fmt(addPeriod(parse(term), it.freq.n, it.freq.unit));
  const days = daysUntil(by(term)), watch = !isQuietRenewal(it) || term === c.commitEnd;
  return { by: by(term), term, days, notice: c.notice, committed, missed: term !== c.commitEnd && term !== it.nextDate && by(it.nextDate) < T, watch, alert: watch && days <= state.settings.soonDays };
}
/* Contrats dont la date limite de résiliation mérite un rappel, la plus proche d'abord */
const cancelWatch = () => liveItems().map(it => ({ it, ci: cancelInfo(it) })).filter(x => x.ci && x.ci.watch).sort((a, b) => a.ci.by.localeCompare(b.ci.by));

function statusOf(it) {
  if (it.archived) return 'done';
  const d = daysUntil(it.nextDate);
  if (it.cat === 'garantie' && d < 0) return 'expired';
  if (isQuietRenewal(it)) return 'ok';
  if (d < 0) return 'late';
  if (it.cat === 'routine') return d === 0 ? 'urgent' : d <= (periodDays(it.freq) <= 7 ? 1 : 3) ? 'soon' : 'ok';
  const s = dateStatus(d);
  const k = kmStatus(it);
  return k && RANK[k] > RANK[s] ? k : s;
}
const RANK = { ok: 0, soon: 1, urgent: 2, late: 3 };
const dateStatus = d => (d < 0 ? 'late' : d <= state.settings.urgentDays ? 'urgent' : d <= state.settings.soonDays ? 'soon' : 'ok');
/* Le kilométrage est plus pressant que la date : c'est lui qui explique la pastille */
function kmLead(it) {
  if (it.archived || it.cat !== 'vehicule') return null;
  const k = kmStatus(it);
  return k && RANK[k] > RANK[dateStatus(daysUntil(it.nextDate))] ? kmInfo(it) : null;
}
const kmText = k => (k.left < 0 ? `Dépassé de ${nfInt.format(-k.left)} km` : k.left === 0 ? 'Kilométrage atteint' : `Encore ${nfInt.format(k.left)} km`);

/* ---------- Kilométrage ----------
   Compteur d'un véhicule : le plus grand des relevés notés à la main (state.odo) et des kilométrages
   saisis en validant un entretien. Un entretien « tous les X km » compare ce compteur au kilométrage
   du dernier passage. Le statut ne repose que sur des kilométrages vraiment relevés ; les km par an
   (state.odo[véhicule].perYear, venus du questionnaire) servent seulement à estimer le compteur du
   jour et la date probable du prochain passage. */
const KM_URGENT = 1000, KM_SOON = 3000;
function odoOf(asset) {
  if (!asset) return null;
  const m = state.odo && state.odo[asset];
  let best = m && +m.km > 0 ? { km: +m.km, date: m.date } : null;
  for (const it of state.items) if (it.asset === asset) for (const h of it.history) if (h.km && (!best || h.km > best.km)) best = { km: h.km, date: h.date };
  return best;
}
/* Compteur estimé aujourd'hui : dernier kilométrage connu + km par an × temps écoulé */
function odoEstimate(asset) {
  const o = odoOf(asset); if (!o) return null;
  const m = state.odo && state.odo[asset], perYear = m && +m.perYear > 0 ? +m.perYear : 0;
  const days = Math.max(0, daysBetween(parse(o.date), today()));
  return { km: o.km, date: o.date, perYear, est: Math.round(o.km + perYear * days / 365.25), guessed: perYear > 0 && days > 0 };
}
function kmInfo(it) {
  if (it.cat !== 'vehicule' || !it.km || it.archived) return null;
  const o = odoEstimate(it.asset), last = it.history.find(h => h.km);
  if (!o || !last) return { current: o ? o.km : null, last: last ? last.km : null, left: null };
  const due = last.km + it.km, r = { current: o.km, last: last.km, due, left: due - o.km };
  if (o.perYear) { r.perYear = o.perYear; r.estLeft = due - o.est; r.dueDate = fmt(addDays(parse(o.date), Math.round((due - o.km) / o.perYear * 365.25))); }
  return r;
}
function kmStatus(it) {
  const k = kmInfo(it);
  if (!k || k.left === null) return null;
  return k.left <= 0 ? 'late' : k.left <= KM_URGENT ? 'urgent' : k.left <= KM_SOON ? 'soon' : 'ok';
}

/* ---------- Relevés de compteurs ---------- */
function meterUnit(it) { const t = norm(it.title); return /elec/.test(t) ? 'kWh' : /eau|gaz/.test(t) ? 'm³' : ''; }
/* Consommation entre deux relevés successifs (du plus ancien au plus récent) */
function meterSeries(it) {
  const r = it.history.filter(h => h.value != null).slice().sort((a, b) => a.date.localeCompare(b.date));
  const out = [];
  for (let i = 1; i < r.length; i++) {
    const days = daysBetween(parse(r[i - 1].date), parse(r[i].date)), used = r[i].value - r[i - 1].value;
    if (days > 0 && used >= 0) out.push({ from: r[i - 1].date, to: r[i].date, days, used, perMonth: used / days * 30.44 });
  }
  return out;
}
function meterStats(it) {
  const last = it.history.find(h => h.value != null);
  if (!last) return null;
  const s = meterSeries(it).slice(-3), days = sum(s.map(x => x.days));
  return { last, perMonth: days ? sum(s.map(x => x.used)) / days * 30.44 : null, periods: meterSeries(it) };
}

/* Hausse de prix d'un contrat : dernier changement de tarif du journal des prix */
function priceRise(it) {
  const p = it.prices; if (p.length < 2) return null;
  const a = p[p.length - 2].c, last = p[p.length - 1];
  return a > 0 && last.c > a * 1.02 && daysBetween(parse(last.d), today()) <= 365 ? { from: a, to: last.c, pct: (last.c / a - 1) * 100, date: last.d } : null;
}
const dispStatus = it => { const s = statusOf(it); return s === 'ok' && CATS[it.cat].recurring ? 'active' : s; };
const isUrgent = it => { const s = statusOf(it); return s === 'late' || s === 'urgent'; };
const isDoneRecently = it => it.archived || statusOf(it) === 'expired' || (!!it.lastDone && daysBetween(parse(it.lastDone), today()) <= 30);
const liveItems = () => state.items.filter(i => !i.archived && statusOf(i) !== 'expired');
const getItem = id => state.items.find(i => i.id === id);
const byDate = (a, b) => a.nextDate.localeCompare(b.nextDate);
const weight = it => annualCost(it) || +it.cost || 0;

function sortItems(arr) {
  return arr.slice().sort((a, b) => {
    if (ui.sort === 'cost' && ui.view === 'contrats') return weight(b) - weight(a) || byDate(a, b);
    if (ui.sort === 'name') return a.title.localeCompare(b.title, 'fr');
    return (a.archived - b.archived) || byDate(a, b);
  });
}
function passSearch(it) {
  const q = norm(ui.q).trim();
  if (!q) return true;
  return norm([it.title, it.notes, it.asset, CATS[it.cat].label, CATS[it.cat].short].join(' ')).includes(q);
}
function passStatus(it, s = ui.status) {
  const st = statusOf(it);
  switch (s) {
    case 'todo': return st === 'late' || st === 'urgent' || st === 'soon';
    case 'late': return st === 'late';
    case 'urgent': return st === 'late' || st === 'urgent';
    case 'soon': return st === 'soon';
    case 'ok': return st === 'ok';
    case 'done': return isDoneRecently(it);
    case 'verify': return it.verify && !it.archived;
    default: return st !== 'done' && st !== 'expired';
  }
}
function scoped(cats) {
  const useCat = (ui.view === 'all' || ui.view === 'timeline') && ui.cat !== 'all';
  return state.items.filter(it => (!cats || cats.includes(it.cat)) && (!useCat || it.cat === ui.cat) && passSearch(it));
}
/* Reconduction tacite : la date avance toute seule une fois passée */
function rollAuto() {
  const T = today(); let changed = false;
  for (const it of state.items) {
    if (!it.autoRenew || it.archived || it.freq.unit === 'once') continue;
    let d = parse(it.nextDate), g = 0;
    if (d >= T) continue;
    if (it.anchor === 'due' && it.shiftedFrom) d = parse(it.shiftedFrom);
    while (d < T && g++ < 3000) d = addPeriod(d, it.freq.n, it.freq.unit);
    it.nextDate = fmt(d); it.shiftedFrom = null; changed = true;
  }
  return changed;
}

/* ============================================================
   Libellés
   ============================================================ */
function freqLabel(f) {
  if (!f || f.unit === 'once') return 'Une fois';
  const n = +f.n || 1;
  if (f.unit === 'month') return ({ 1: 'Mensuel', 2: 'Bimestriel', 3: 'Trimestriel', 6: 'Semestriel', 12: 'Annuel' })[n] || `Tous les ${n} mois`;
  if (f.unit === 'year') return n === 1 ? 'Annuel' : `Tous les ${n} ans`;
  if (f.unit === 'week') return n === 1 ? 'Hebdomadaire' : `Toutes les ${n} semaines`;
  return n === 1 ? 'Quotidien' : `Tous les ${n} jours`;
}
function humanDur(d) {
  if (d < 31) return `${d} j`;
  if (d < 365) return `${Math.max(1, Math.round(d / 30.44))} mois`;
  const y = d / 365.25;
  if (y < 2) { const r = Math.round(y * 10) / 10; return `${String(r).replace('.', ',')} an`; }
  return `${Math.round(y)} ans`;
}
function relLabel(it) {
  if (it.archived) return it.lastDone ? `Fait le ${fmtDate(it.lastDone)}` : 'Archivé';
  const d = daysUntil(it.nextDate);
  if (it.cat === 'garantie') {
    if (d < 0) return `Expirée depuis ${humanDur(-d)}`;
    return d === 0 ? 'Expire aujourd’hui' : `Expire dans ${humanDur(d)}`;
  }
  const k = kmLead(it);
  if (k) return kmText(k);
  if (d < 0) return `En retard de ${humanDur(-d)}`;
  if (d === 0) return 'Aujourd’hui';
  if (d === 1) return 'Demain';
  return `Dans ${humanDur(d)}`;
}
const relCls = st => REL_CLS[st] || 'muted';
const dateLabel = it => ({ assurance: 'Reconduction', abonnement: 'Renouvellement', garantie: 'Fin de garantie', compteur: 'Prochain relevé', admin: 'Échéance', sante: 'Prochain rendez-vous', vehicule: 'Prochaine intervention', logement: 'Prochain entretien', routine: 'Prochaine fois' })[it.cat] || 'Prochaine échéance';
const isDark = () => document.documentElement.classList.contains('dark');
const catColor = c => (isDark() ? CATS[c].dark : CATS[c].light);
function catIcon(cat, size = 'md') {
  const col = catColor(cat);
  const box = { sm: 'h-8 w-8 rounded-lg', md: 'h-10 w-10 rounded-xl', lg: 'h-12 w-12 rounded-2xl' }[size];
  const ic = { sm: 'h-4 w-4', md: 'h-[18px] w-[18px]', lg: 'h-6 w-6' }[size];
  return `<span class="grid ${box} shrink-0 place-items-center" style="background:${hexA(col, 0.14)};color:${col}"><i data-lucide="${CATS[cat].icon}" class="${ic}"></i></span>`;
}
const pill = st => `<span class="pill ${STATUS[st].pill}"><span class="h-1.5 w-1.5 rounded-full ${STATUS[st].dot}"></span>${STATUS[st].label}</span>`;
function costText(it) {
  const c = +it.cost || 0;
  if (!c) return '';
  if (it.costPeriod === 'month') return `${eur(c)}/mois`;
  if (it.costPeriod === 'year') return `${eur(c)}/an`;
  return eur(c);
}
function costBlock(it) {
  const c = +it.cost || 0;
  if (!c) return '';
  const a = annualCost(it);
  if (it.costPeriod === 'month') return `<div class="text-right"><div class="text-sm font-bold tabular-nums">${eur(c)}<span class="text-xs font-medium muted"> /mois</span></div><div class="text-[11px] tabular-nums muted">${eur0(a)} /an</div></div>`;
  if (it.costPeriod === 'year') return `<div class="text-right"><div class="text-sm font-bold tabular-nums">${eur(c)}<span class="text-xs font-medium muted"> /an</span></div><div class="text-[11px] tabular-nums muted">≈ ${eur(Math.round(c / 12 * 100) / 100)} /mois</div></div>`;
  return `<div class="text-right"><div class="text-sm font-bold tabular-nums">${eur(c)}</div>${a && Math.round(a) !== Math.round(c) ? `<div class="text-[11px] tabular-nums muted">${eur0(a)} /an</div>` : ''}</div>`;
}

/* ============================================================
   Anciens exemples : le hub ne les charge plus, la liste sert seulement à les reconnaître pour les
   retirer (et de jeu d'essai aux tests)
   ============================================================ */
function mk(title, cat, f, nextDate, cost = 0, costPeriod = 'occurrence', x = {}) {
  const T = today(); let lastDone = null, history = [];
  if (f[1] !== 'once' && !x.auto) {
    const l = addPeriod(parse(nextDate), -f[0], f[1]);
    if (l <= T) { lastDone = fmt(l); history = [{ date: lastDone }]; }
  }
  return normalize({ title, cat, freq: { n: f[0], unit: f[1] }, nextDate, cost, costPeriod, autoRenew: !!x.auto, anchor: x.anchor, asset: x.asset, notes: x.notes, km: x.km, startDate: x.start, lastDone, history });
}
function seed() {
  const T = today();
  const d = n => fmt(addDays(T, n));
  const on = (m, day) => { let x = new Date(T.getFullYear(), m - 1, day); if (x < T) x = new Date(T.getFullYear() + 1, m - 1, day); return fmt(x); };
  return [
    mk('Vidange + filtre à huile', 'vehicule', [1, 'year'], d(-6), 120, 'occurrence', { asset: 'Voiture', km: 15000, notes: 'Huile 5W30, 4,5 L.' }),
    mk('Pose pneus hiver', 'vehicule', [1, 'year'], d(4), 60, 'occurrence', { asset: 'Voiture', notes: 'Pneus stockés au garage.' }),
    mk('Contrôle technique', 'vehicule', [2, 'year'], d(45), 78, 'occurrence', { asset: 'Voiture' }),
    mk('Pose pneus été', 'vehicule', [1, 'year'], on(4, 10), 60, 'occurrence', { asset: 'Voiture' }),
    mk('Bougies d’allumage', 'vehicule', [2, 'year'], d(290), 80, 'occurrence', { asset: 'Voiture', km: 60000 }),
    mk('Révision complète', 'vehicule', [1, 'year'], d(132), 220, 'occurrence', { asset: 'Moto', km: 12000 }),
    mk('Kit chaîne', 'vehicule', [3, 'year'], d(410), 180, 'occurrence', { asset: 'Moto', km: 25000 }),
    mk('Permis de conduire (titre)', 'vehicule', [15, 'year'], d(2350), 0, 'occurrence', { anchor: 'done' }),

    mk('Assurance auto', 'assurance', [1, 'year'], d(21), 48, 'month', { asset: 'Voiture', auto: true }),
    mk('Assurance moto', 'assurance', [1, 'year'], on(3, 1), 210, 'year', { asset: 'Moto', auto: true }),
    mk('Assurance habitation', 'assurance', [1, 'year'], d(64), 22, 'month', { auto: true }),
    mk('Mutuelle santé', 'assurance', [1, 'year'], on(1, 1), 65, 'month', { auto: true, notes: 'Résiliable à tout moment après un an.' }),
    mk('Prévoyance', 'assurance', [1, 'year'], d(160), 18, 'month', { auto: true }),
    mk('Protection juridique', 'assurance', [1, 'year'], d(220), 7, 'month', { auto: true }),

    mk('Box internet', 'abonnement', [1, 'year'], d(95), 34.99, 'month', { auto: true, notes: 'Fin d’engagement : comparer les offres.' }),
    mk('Forfait mobile', 'abonnement', [1, 'year'], d(180), 12.99, 'month', { auto: true }),
    mk('Streaming vidéo', 'abonnement', [1, 'month'], d(12), 13.49, 'month', { auto: true }),
    mk('Streaming musical', 'abonnement', [1, 'month'], d(3), 10.99, 'month', { auto: true }),
    mk('Stockage cloud', 'abonnement', [1, 'year'], d(27), 29.99, 'year', { auto: true }),
    mk('Salle de sport', 'abonnement', [1, 'year'], d(10), 34.9, 'month', { auto: true, notes: 'Engagement 12 mois, préavis d’un mois.' }),

    mk('Relevé compteur électricité', 'compteur', [1, 'month'], d(2), 0),
    mk('Relevé compteur gaz', 'compteur', [2, 'month'], d(33), 0),
    mk('Relevé compteur eau', 'compteur', [6, 'month'], d(48), 0),

    mk('Ramonage poêle à bois', 'logement', [1, 'year'], d(-12), 75, 'occurrence', { notes: 'Obligatoire : garder le certificat pour l’assurance.' }),
    mk('Filtre à eau (cartouche)', 'logement', [3, 'month'], d(-2), 25),
    mk('Purge des radiateurs', 'logement', [1, 'year'], d(1), 0),
    mk('Sel adoucisseur', 'logement', [2, 'month'], d(16), 15),
    mk('Entretien chaudière', 'logement', [1, 'year'], d(25), 120),
    mk('Nettoyage VMC', 'logement', [6, 'month'], d(70), 0),
    mk('Cartouches d’encre', 'logement', [6, 'month'], d(88), 45),
    mk('Piles détecteurs de fumée', 'logement', [1, 'year'], d(150), 12),
    mk('Nettoyage gouttières', 'logement', [1, 'year'], d(340), 0),
    mk('Vidange fosse septique', 'logement', [4, 'year'], d(700), 250),

    mk('Smartphone', 'garantie', [0, 'once'], d(18), 0, 'occurrence', { start: fmt(addDays(T, -712)) }),
    mk('Lave-linge', 'garantie', [0, 'once'], d(210), 0, 'occurrence', { start: fmt(addDays(T, -520)), notes: 'Facture rangée dans le dossier « Maison ».' }),
    mk('Ordinateur portable', 'garantie', [0, 'once'], d(480), 0, 'occurrence', { start: fmt(addDays(T, -250)) }),
    mk('Téléviseur', 'garantie', [0, 'once'], d(-40), 0, 'occurrence', { start: fmt(addDays(T, -770)) }),

    mk('Carte bancaire (expiration)', 'admin', [3, 'year'], d(52), 0),
    mk('Passeport', 'admin', [10, 'year'], d(240), 86, 'occurrence', { anchor: 'done' }),
    mk('Déclaration de revenus', 'admin', [1, 'year'], on(5, 21), 0, 'occurrence', { notes: 'Fenêtre mai–juin, date limite selon le département.' }),
    mk('Taxe foncière', 'admin', [1, 'year'], on(10, 15), 980),
    mk('Carte d’identité', 'admin', [10, 'year'], d(1650), 0, 'occurrence', { anchor: 'done' }),

    mk('Dentiste (contrôle)', 'sante', [1, 'year'], d(-20), 30),
    mk('Renouvellement ordonnance', 'sante', [3, 'month'], d(5), 0),
    mk('Vaccin grippe', 'sante', [1, 'year'], d(9), 0),
    mk('Bilan sanguin', 'sante', [1, 'year'], d(92), 0),
    mk('Ophtalmologiste', 'sante', [2, 'year'], d(180), 50),
  ];
}
