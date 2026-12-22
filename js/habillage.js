/* Life & Home Hub : Habillage. Chargé par life-home-hub.html, dans l'ordre des fichiers js/. */
'use strict';

/* ============================================================
   Habillage : barre latérale, en-tête, routage
   ============================================================ */
const icons = () => { if (window.lucide) lucide.createIcons(); };

/* Échéances urgentes ou en retard. Ce nombre ne s'affiche qu'une fois par écran : barre du bas ou barre latérale */
const urgentCount = () => liveItems().filter(isUrgent).length;
/* Couleur d'un compteur : rouge s'il y a du retard, orange si c'est pour bientôt, neutre pour les courses */
const lateIn = cats => liveItems().some(i => (!cats || cats.includes(i.cat)) && statusOf(i) === 'late');
const badgeTone = s => (s === 'courses' ? 'calme' : s === 'echeances' && !lateIn() ? 'tiede' : '');
const pageTone = k => (VIEWS[k].cats && !lateIn(VIEWS[k].cats) ? 'tiede' : '');
function navBadge(key) {
  const cats = VIEWS[key].cats;
  if (VIEWS[key].life) return key === 'sport' ? 0 : LIFE.badge(key);
  if (!cats) return 0;
  return liveItems().filter(i => cats.includes(i.cat) && isUrgent(i)).length;
}
/* Espaces : la barre du bas (téléphone) et la barre latérale (ordinateur) ; leurs pages sont les onglets du haut */
const SPACES = {
  accueil:   { label: 'Accueil',   icon: 'house',         tabs: ['semaine', 'timeline', 'bilan'] },
  echeances: { label: 'Échéances', icon: 'list-checks',   tabs: ['all', 'routines', 'vehicules', 'contrats', 'logement', 'admin', 'urgence'] },
  vie:       { label: 'Vie perso', icon: 'heart',         tabs: ['loisirs', 'habitudes', 'sport', 'forme', 'projets', 'minitaku', 'carnet'] },
  courses:   { label: 'Courses',   icon: 'shopping-cart', tabs: ['courses'] },
  reglages:  { label: 'Réglages',  icon: 'settings',      tabs: ['settings', 'questionnaire'] },
};
const spaceOf = v => Object.keys(SPACES).find(s => SPACES[s].tabs.includes(v)) || 'accueil';
const tabLabel = k => VIEWS[k].tab || VIEWS[k].label;
/* Ordre enregistré des onglets d'un espace (repris de l'ancien menu « Pilotage » ou « Modules »), complété des onglets ajoutés depuis */
const OLD_GROUP = { accueil: 'pilotage', echeances: 'modules' };
function navOrder(g) {
  const def = SPACES[g].tabs, o = state.settings.navOrder || {}, old = o[OLD_GROUP[g]];
  const saved = (o[g] || (old ? [def[0], ...old] : [])).filter((k, i, a) => def.includes(k) && a.indexOf(k) === i);
  return [...saved, ...def.filter(k => !saved.includes(k))];
}
function spaceBadge(s) {
  if (s === 'echeances') return urgentCount();
  if (s === 'courses') return state.life.shopping.filter(i => !i.done).length;
  return s === 'vie' ? sum(SPACES.vie.tabs.map(navBadge)) : 0;
}
/* Dernier onglet ouvert dans chaque espace (propre à l'appareil) : on y revient en touchant l'espace */
const LAST_KEY = 'lifehomehub.onglets.v1';
const lastTab = (() => { try { const o = JSON.parse(localStorage.getItem(LAST_KEY)); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } })();
function keepLastTab(v) {
  const g = spaceOf(v); if (lastTab[g] === v) return;
  lastTab[g] = v; try { localStorage.setItem(LAST_KEY, JSON.stringify(lastTab)); } catch (e) {}
}
/* Toucher l'espace déjà ouvert : remonte en haut, puis revient à son premier onglet */
function goSpace(g) {
  const tabs = navOrder(g), m = fEl('main');
  if (spaceOf(ui.view) !== g) return nav(tabs.includes(lastTab[g]) ? lastTab[g] : tabs[0]);
  if (m.scrollTop > 40 || ui.view === tabs[0] || ui.note) { if (ui.note) nav(ui.view); else m.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  nav(tabs[0]);
}
/* Groupes repliés dans la barre latérale (propre à l'appareil) */
const FOLD_KEY = 'lifehomehub.menu.v1';
const folded = new Set((() => { try { const a = JSON.parse(localStorage.getItem(FOLD_KEY)); return Array.isArray(a) ? a : []; } catch (e) { return []; } })());
function toggleFold(g) {
  if (!folded.delete(g)) folded.add(g);
  try { localStorage.setItem(FOLD_KEY, JSON.stringify([...folded])); } catch (e) {}
  renderSidebar(); icons();
}
/* Une page dans la barre latérale : un point quand quelque chose y attend, un nombre pour les courses */
function sidePage(k, label = tabLabel(k)) {
  const on = ui.view === k || (k === 'settings' && spaceOf(ui.view) === 'reglages'), n = k === 'courses' ? spaceBadge(k) : navBadge(k);
  const mark = !n ? '' : k === 'courses' ? `<span class="compte calme ml-auto">${n}</span>` : `<span class="point ${pageTone(k)}" title="${n} à traiter"></span><span class="sr-only">${n} à traiter</span>`;
  return `<a href="#/${k}" class="spage ${on ? 'on' : ''}" data-action="nav" data-view="${k}" title="${esc(VIEWS[k].label)}" ${on ? 'aria-current="page"' : ''}><i data-lucide="${VIEWS[k].icon}" class="h-[17px] w-[17px] shrink-0"></i><span class="nav-label min-w-0 truncate">${esc(label)}</span>${mark}</a>`;
}
function sideGroup(g) {
  const S = SPACES[g], n = spaceBadge(g), shut = folded.has(g) && !state.settings.collapsed, tabs = navOrder(g).filter(k => !shut || k === ui.view);
  return `<section class="side-g mt-2"><button type="button" class="sgroup" data-action="fold" data-value="${g}" aria-expanded="${!shut}"><span class="min-w-0 truncate">${esc(S.label)}</span>${n ? `<span class="compte ${badgeTone(g)}" title="${n} à traiter">${n}</span>` : ''}<i data-lucide="chevron-down" class="chev ml-auto h-3.5 w-3.5 shrink-0 transition"></i></button>
    <div class="space-y-0.5" ${shut ? '' : `data-nav-group="${g}"`}>${tabs.map(k => sidePage(k)).join('')}</div></section>`;
}
/* Barre latérale (ordinateur seulement) : toutes les pages, rangées par espace ; Réglages en bas */
function renderSidebar() {
  const aside = fEl('sidebar'), collapsed = state.settings.collapsed, list = aside.querySelector('nav'), y = list ? list.scrollTop : 0;
  aside.classList.toggle('is-collapsed', collapsed);
  aside.innerHTML = `
    <div class="brand flex h-14 shrink-0 items-center gap-2.5 px-4 pt-1">
      <span class="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-indigo-600 text-on"><i data-lucide="house" class="h-[18px] w-[18px]"></i></span>
      <div class="nav-label min-w-0 truncate font-extrabold tracking-tight">Life &amp; Home</div>
    </div>
    <div class="shrink-0 px-3 pb-2 pt-1"><button type="button" class="btn btn-primary w-full px-2" data-action="quick" title="Ajouter : écris, le hub range (touche A)" aria-label="Ajouter"><i data-lucide="plus" class="h-[18px] w-[18px]"></i><span class="nav-label">Ajouter</span></button></div>
    <nav class="min-h-0 flex-1 overflow-y-auto px-3 pb-3 pt-1">
      <div class="space-y-0.5" data-nav-group="accueil">${navOrder('accueil').map(k => sidePage(k)).join('')}</div>
      <div class="mt-0.5">${sidePage('courses')}</div>
      ${['echeances', 'vie'].map(sideGroup).join('')}
    </nav>
    <div class="side-bottom flex shrink-0 items-center gap-1 border-t border-slate-200/70 p-2.5 dark:border-white/[0.05]">
      <div class="min-w-0 flex-1">${sidePage('settings', 'Réglages')}</div>
      <button type="button" class="icon-btn" data-action="collapse" title="${collapsed ? 'Déplier' : 'Replier'} le menu" aria-label="${collapsed ? 'Déplier' : 'Replier'} le menu"><i data-lucide="${collapsed ? 'panel-left-open' : 'panel-left-close'}" class="h-[18px] w-[18px]"></i></button>
    </div>`;
  if (y) aside.querySelector('nav').scrollTop = y; // la liste reste où elle était
}
/* Onglets du haut (téléphone et tablette) : les pages de l'espace ouvert. Sur ordinateur, la barre latérale les montre déjà, sauf celles des Réglages */
function renderSubtabs() {
  const g = spaceOf(ui.view), tabs = navOrder(g), el = fEl('subtabs');
  el.classList.toggle('hidden', tabs.length < 2); el.classList.toggle('lg:hidden', g !== 'reglages');
  el.setAttribute('aria-label', 'Onglets : ' + SPACES[g].label);
  el.innerHTML = tabs.length < 2 ? '' : `<div class="subtabs" data-nav-group="${g}">${tabs.map(k => {
    const on = k === ui.view, n = navBadge(k);
    return `<a href="#/${k}" class="stab ${on ? 'on' : ''}" data-action="nav" data-view="${k}" ${on ? 'aria-current="page"' : ''}>${esc(tabLabel(k))}${n ? `<span class="stab-n ${pageTone(k)}">${n}</span>` : ''}</a>`;
  }).join('')}</div>`;
  const row = el.firstElementChild, on = row && row.querySelector('.stab.on');
  if (on) row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2; // l'onglet ouvert reste visible
}
function renderHeader() {
  const v = VIEWS[ui.view];
  const home = ui.view === 'semaine';
  fEl('page-title').textContent = home ? cap(dfDayLong.format(today())) : v.label;
  fEl('page-sub').textContent = home ? 'Aujourd’hui' : v.sub;
  const n = urgentCount();
  const tb = fEl('theme-btn');
  tb.innerHTML = `<i data-lucide="${isDark() ? 'sun' : 'moon'}" class="h-[18px] w-[18px]"></i>`;
  tb.title = isDark() ? 'Passer en mode clair' : 'Passer en mode sombre';
  const on = spaceOf(ui.view) === 'reglages', gear = fEl('gear');
  gear.classList.toggle('text-indigo-600', on); gear.classList.toggle('dark:text-indigo-300', on);
  if (on) gear.setAttribute('aria-current', 'page'); else gear.removeAttribute('aria-current');
  document.title = (n ? `(${n}) ` : '') + 'Life & Home Hub';
}
function viewHTML(v) {
  let html;
  if (v === 'semaine') html = LIFE.weekView();
  else if (v === 'bilan') html = BILAN.view();
  else if (v === 'urgence') html = URGENCE.view();
  else if (v === 'all') html = viewAll();
  else if (v === 'timeline') html = CAL.view();
  else if (v === 'settings') html = viewSettings();
  else if (v === 'questionnaire') html = Q.view();
  else if (v === 'sport') html = SPORT.view();
  else if (v === 'habitudes') html = HABITS.view();
  else if (VIEWS[v].life) html = LIFE.view(v);
  else html = viewModule(v);
  // « Toutes les échéances » place déjà ce bloc elle-même ; partout ailleurs il vient en tête
  if (v !== 'all' && ui.q.trim()) html = SEARCH.block(ui.q) + html;
  return { html };
}
function renderView() {
  const v = ui.view, { html } = viewHTML(v);
  fEl('view').innerHTML = `<div class="${ui.animate ? 'view-enter' : ''}">${html}</div>`;
  ui.animate = false;
  icons();
  if (ui.hit) { const h = ui.hit; ui.hit = null; setTimeout(() => SEARCH.focusHit(h), 90); }
  if (ui.recap) { const k = ui.recap; ui.recap = ''; setTimeout(() => { const el = fEl('view').querySelector(`[data-keep="${CSS.escape(k)}"]`); const now = el && el.querySelector('details[open] [data-now]'); if (el) SEARCH.flash(now || el, now ? 'center' : 'start'); }, 90); }
}
/* Barre du bas (téléphone et tablette) : les quatre espaces autour de l'ajout ; Réglages est dans l'en-tête */
function renderTabbar() {
  const cur = spaceOf(ui.view);
  const tab = s => { const S = SPACES[s], on = cur === s, n = spaceBadge(s); return `<a href="#/${navOrder(s)[0]}" class="tab ${on ? 'on' : ''}" data-action="space" data-space="${s}" ${on ? 'aria-current="page"' : ''}><span class="tab-ic"><i data-lucide="${S.icon}" class="h-[22px] w-[22px]"></i></span><span>${S.label}</span>${n ? `<span class="tab-badge ${badgeTone(s)}">${n}</span>` : ''}</a>`; };
  fEl('tabbar').innerHTML = `<div class="mx-auto grid max-w-lg grid-cols-5 items-center px-1">
    ${tab('accueil')}${tab('echeances')}
    <div class="grid place-items-center"><button type="button" class="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-600 text-on transition active:scale-95" data-action="quick" aria-label="Ajouter"><i data-lucide="plus" class="h-6 w-6"></i></button></div>
    ${tab('vie')}${tab('courses')}
  </div>`;
}
function renderAll() { renderSidebar(); renderHeader(); renderSubtabs(); renderTabbar(); renderView(); appBadge(); }
/* Nombre d'urgences sur l'icône de l'application installée */
let badgeN = -1;
function appBadge() {
  if (!('setAppBadge' in navigator)) return;
  const n = urgentCount(); if (n === badgeN) return; badgeN = n;
  (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
}

/* Glisser-déposer des pages à la souris, pour changer leur ordre : onglets du haut (vert = faux) et barre latérale (vert = vrai) ; au doigt, la rangée défile */
[['subtabs', '.stab', false], ['sidebar', '.spage', true]].forEach(([box, item, vert]) => {
  const bar = fEl(box), at = e => (vert ? e.clientY : e.clientX);
  let drag = null; // { el, group, start, moved, id }
  bar.addEventListener('pointerdown', e => {
    const a = e.target.closest('[data-nav-group] ' + item);
    if (!a || e.button > 0 || e.pointerType !== 'mouse') return;
    drag = { el: a, group: a.parentElement, start: at(e), moved: false, id: e.pointerId };
  });
  bar.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved) {
      if (Math.abs(at(e) - drag.start) < 6) return;
      drag.moved = true;
      try { bar.setPointerCapture(e.pointerId); } catch (_) {}
      drag.el.classList.add('ring-2', 'ring-indigo-500/60', 'opacity-80');
      document.body.style.userSelect = 'none';
    }
    e.preventDefault();
    const sibs = [...drag.group.children].filter(x => x !== drag.el);
    const after = sibs.find(x => { const r = x.getBoundingClientRect(); return at(e) < (vert ? r.top + r.height / 2 : r.left + r.width / 2); });
    drag.group.insertBefore(drag.el, after || null);
  });
  const end = e => {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const d = drag; drag = null;
    document.body.style.userSelect = '';
    if (!d.moved) return;
    d.el.classList.remove('ring-2', 'ring-indigo-500/60', 'opacity-80');
    blockClickUntil = Date.now() + 400; // le clic qui suit le relâchement ne doit pas ouvrir l'onglet
    const g = d.group.dataset.navGroup;
    state.settings.navOrder = { ...(state.settings.navOrder || {}), [g]: [...d.group.children].map(x => x.dataset.view) };
    save();
    renderSidebar(); renderSubtabs(); renderTabbar(); icons();
  };
  let blockClickUntil = 0;
  bar.addEventListener('click', ev => { if (Date.now() < blockClickUntil) { ev.preventDefault(); ev.stopPropagation(); } }, true);
  bar.addEventListener('pointerup', end);
  bar.addEventListener('pointercancel', end);
  bar.addEventListener('dragstart', e => { if (e.target.closest && e.target.closest(item)) e.preventDefault(); });
});

function route() {
  let [v, note] = location.hash.replace(/^#\/?/, '').split('/'); // « carnet/<note> » : une note ouverte
  // raccourcis de l'icône (appui long sur le téléphone)
  if (v === 'ajouter') { v = 'semaine'; history.replaceState(null, '', '#/semaine'); setTimeout(openQuick, 60); }
  if (v === 'partage') { v = 'semaine'; history.replaceState(null, '', '#/semaine'); setTimeout(takeShared, 60); }
  if (v === 'overview') { v = 'semaine'; history.replaceState(null, '', '#/semaine'); } // ancienne « Vue d'ensemble », réunie à l'accueil
  const prev = ui.view, was = ui.note;
  ui.view = VIEWS[v] ? v : 'semaine';
  ui.note = v === 'carnet' && note ? cleanId(note) : '';
  keepLastTab(ui.view);
  if (ui.note !== was) LIFE.closeForms();
  ui.animate = prev !== ui.view || !ui.booted;
  renderAll();
  if (prev !== ui.view || was !== ui.note || window.innerWidth < 1024) fEl('main').scrollTo({ top: 0 });
}
function nav(view, opts = {}) {
  if (!VIEWS[view]) view = 'semaine';
  ui.status = opts.status || 'all';
  ui.cat = 'all'; ui.filters = false; ui.month = 0; ui.calDay = null; ui.weekDay = ''; ui.homeEdit = false;
  LIFE.closeForms(); HABITS.close(); if (ui.hit) LIFE.reveal(view, ui.hit);
  const h = '#/' + view + (opts.note ? '/' + opts.note : '');
  if (location.hash !== h) location.hash = h; else route();
}
/* Recherche repliée derrière la loupe sur téléphone */
function setSearch(open) {
  fEl('search-wrap').classList.toggle('hidden', !open);
  fEl('search-btn').setAttribute('aria-expanded', open);
  if (open) fEl('search').focus(); else if (ui.q) clearSearch();
}
/* Couleurs affichées : « clair », ou le thème sombre choisi */
const lookOf = () => (state.settings.theme === 'light' ? 'clair' : state.settings.look);
function applyTheme() {
  const el = document.documentElement, k = lookOf();
  el.classList.toggle('dark', k !== 'clair');
  if (k === 'noir' || k === 'foret') el.dataset.look = k; else delete el.dataset.look;
  const m = $('meta[name="theme-color"]'); if (m) m.content = LOOKS[k][3];
}
/* t : « light », « dark » (le dernier thème sombre choisi) ou le nom d'un des quatre thèmes */
function setTheme(t) {
  state.settings.theme = t === 'light' || t === 'clair' ? 'light' : 'dark';
  if (t !== 'clair' && LOOKS[t]) state.settings.look = t;
  applyTheme(); save(); renderAll();
}
const toggleTheme = () => setTheme(isDark() ? 'light' : 'dark');
function updateSearchUI() {
  const has = !!ui.q;
  fEl('search-clear').classList.toggle('hidden', !has);
  fEl('search-kbd').classList.toggle('md:block', !has);
}
function clearSearch() { ui.q = ''; fEl('search').value = ''; updateSearchUI(); renderView(); }
function defaultCat() {
  const c = VIEWS[ui.view].cats;
  if (c && c.length === 1) return c[0];
  if ((ui.view === 'all' || ui.view === 'timeline') && ui.cat !== 'all') return ui.cat;
  return null;
}
