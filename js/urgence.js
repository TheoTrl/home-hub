/* Life & Home Hub : En cas de pépin. Chargé par life-home-hub.html, dans l'ordre des fichiers js/. */
'use strict';

/* ============================================================
   En cas de pépin : numéros d'urgence, coordonnées des contrats (assistance, n° de contrat),
   contacts utiles (state.life.contacts) et bons réflexes, en un appui depuis le téléphone
   ============================================================ */
const URGENCE = (() => {
  const ic = (n, cls = 'h-4 w-4') => `<i data-lucide="${n}" class="${cls}"></i>`;
  const S = (v, n) => String(v ?? '').slice(0, n);
  const telOf = t => String(t || '').replace(/[^\d+]/g, '').slice(0, 20);
  /* [numéro, nom, quand l'appeler, icône, couleur] */
  const NUMS = [['112', 'Urgences', 'Numéro européen, depuis n’importe quel téléphone', 'siren', 'red'], ['15', 'SAMU', 'Urgence médicale, malaise, blessure grave', 'heart-pulse', 'red'],
    ['18', 'Pompiers', 'Incendie, accident, fuite de gaz', 'flame', 'orange'], ['17', 'Police secours', 'Agression, vol en cours', 'shield', 'indigo'],
    ['114', 'Urgences par SMS', 'Si tu ne peux pas parler', 'message-square-text', 'violet'], ['116 117', 'Médecin de garde', 'Le soir, la nuit et le week-end', 'stethoscope', 'teal'],
    ['3237', 'Pharmacie de garde', 'Service payant', 'pill', 'emerald'], ['0 892 705 705', 'Opposition carte bancaire', 'Perte ou vol de carte (service payant)', 'credit-card', 'amber']];
  const SUGG = ['Médecin traitant', 'Dentiste', 'Pharmacie', 'Plombier', 'Électricien', 'Serrurier', 'Syndic ou propriétaire', 'Voisin (double des clés)', 'Garagiste', 'Vétérinaire', 'Banque'];
  const TIPS = [
    ['droplets', 'Dégât des eaux ou sinistre à la maison', 'Coupe l’eau ou l’électricité si besoin, prends des photos et garde les objets abîmés. Déclare-le à ton assurance habitation dans les 5 jours ouvrés.'],
    ['car', 'Accident ou panne de voiture', 'Mets-toi en sécurité (gilet, triangle). Accident : remplis un constat amiable avec l’autre conducteur et envoie-le à ton assureur dans les 5 jours ouvrés. Panne : appelle l’assistance de ton contrat auto.'],
    ['lock-keyhole', 'Vol ou cambriolage', 'Porte plainte (commissariat ou gendarmerie), fais opposition sur tes cartes, puis préviens ton assurance dans les 2 jours ouvrés.'],
    ['id-card', 'Papiers perdus ou volés', 'Fais une déclaration de perte, ou une plainte en cas de vol, puis refais-les sur le site de l’ANTS.'],
  ];
  let editing = false;
  const contacts = () => state.life.contacts;
  const callRow = (num, name, sub, icon, tone) => `<li><a class="ligne pr-3" href="tel:${telOf(num)}" data-action="link"><span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl ${TONES[tone] || TONES.indigo}">${ic(icon, 'h-5 w-5')}</span>
    <span class="min-w-0 flex-1"><span class="block truncate text-[15px] font-semibold">${name}</span>${sub ? `<span class="block truncate text-xs muted">${sub}</span>` : ''}</span><span class="shrink-0 text-lg font-extrabold tabular-nums text-indigo-700 dark:text-indigo-300">${esc(num)}</span>${ic('phone', 'h-4 w-4 shrink-0 text-indigo-500')}</a></li>`;
  /* Assurances et abonnements avec un téléphone, un numéro ou un espace client ; ceux qui ont un téléphone d'abord */
  const contracts = () => state.items.filter(i => !i.archived && i.contract && (i.contract.phone || i.contract.ref || i.contract.client || i.contract.url))
    .sort((a, b) => !!b.contract.phone - !!a.contract.phone || a.title.localeCompare(b.title, 'fr'));
  function view() {
    const cs = contracts(), list = contacts(), have = new Set(list.map(c => norm(c.t).trim()));
    const edit = c => `<li class="grid grid-cols-[1fr_auto] gap-2 rounded-xl border border-slate-200/70 p-2.5 dark:border-white/[0.07]"><div class="grid min-w-0 gap-2 sm:grid-cols-2">
        <input class="input py-2" data-urg-in="${c.id}.t" value="${esc(c.t)}" placeholder="Qui ? (plombier, médecin…)" aria-label="Nom ou rôle" />
        <input class="input py-2 tabular-nums" data-urg-in="${c.id}.tel" value="${esc(c.tel)}" type="tel" inputmode="tel" placeholder="Téléphone" aria-label="Téléphone" />
        <input class="input py-2 sm:col-span-2" data-urg-in="${c.id}.n" value="${esc(c.n)}" placeholder="Note (adresse, horaires, code…)" aria-label="Note" /></div>
      <button type="button" class="icon-btn h-10 w-10 text-slate-400 hover:text-red-500" data-urg="del" data-id="${c.id}" aria-label="Supprimer ${esc(c.t)}">${ic('trash-2')}</button></li>`;
    const read = c => `<li class="ligne pr-3"><span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl ${TONES.sky}">${ic('user-round', 'h-5 w-5')}</span><span class="min-w-0 flex-1"><span class="block truncate text-[15px] font-semibold">${esc(c.t || 'Contact')}</span><span class="block truncate text-xs muted">${esc(c.n) || 'Pas de téléphone'}</span></span></li>`;
    const mine = `<section class="mb-6"><h2 class="titre-g flex items-center">Mes contacts utiles<small>${list.length}</small><button type="button" class="btn btn-ghost ml-auto px-2.5 py-1 text-xs" data-urg="edit">${ic(editing ? 'check' : 'pencil', 'h-3.5 w-3.5')}${editing ? 'Terminé' : 'Modifier'}</button></h2>
      ${editing ? `<ul class="space-y-2">${list.map(edit).join('')}</ul>
        <div class="mt-3 flex flex-wrap gap-2"><button type="button" class="fchip" data-urg="add" data-value="">${ic('plus', 'h-3.5 w-3.5')}Contact</button>${SUGG.filter(s => !have.has(norm(s).trim())).map(s => `<button type="button" class="fchip" data-urg="add" data-value="${esc(s)}">${ic('plus', 'h-3.5 w-3.5')}${esc(s)}</button>`).join('')}</div>`
        : list.length ? `<ul class="card groupe overflow-hidden">${list.map(c => (telOf(c.tel) ? callRow(c.tel, esc(c.t || 'Contact'), esc(c.n), 'user-round', 'sky') : read(c))).join('')}</ul>`
        : `<button type="button" class="card flex w-full items-center gap-3 p-4 text-left" data-urg="edit">${ic('user-round-plus', 'h-5 w-5 text-indigo-500')}<span class="text-sm">Ajoute ton médecin, un plombier, un voisin qui a tes clés… : un appui suffira pour les appeler.</span></button>`}</section>`;
    const mesContrats = `<section class="mb-6"><h2 class="titre-g">Mes contrats<small>${cs.length}</small></h2>${cs.length ? `<ul class="card groupe overflow-hidden">${cs.map(it => `<li class="px-4 py-3"><div class="flex items-center gap-3">${catIcon(it.cat, 'sm')}<p class="min-w-0 flex-1 truncate font-semibold">${esc(it.title)}</p>${it.asset ? `<span class="chip">${esc(it.asset)}</span>` : ''}</div>${contractLine(it)}</li>`).join('')}</ul>`
      : `<p class="card p-4 text-sm muted">Ajoute le téléphone d’assistance, le numéro de contrat et l’espace client dans la fiche de tes assurances (« Modifier », partie Contrat) : ils apparaîtront ici.</p>`}</section>`;
    return `<div class="grid max-w-5xl items-start gap-x-6 lg:grid-cols-2"><div class="min-w-0">
        ${lineGroup('Urgences', NUMS.length, NUMS.map(([n, name, sub, icon, tone]) => callRow(n, name, sub, icon, tone)))}
        <section class="mb-6"><h2 class="titre-g">Les bons réflexes</h2><div class="space-y-2">${TIPS.map(([icon, t, x]) => `<details class="card px-4 py-3"><summary class="flex cursor-pointer select-none items-center gap-3 font-semibold">${ic(icon, 'h-5 w-5 shrink-0 text-indigo-500')}<span class="flex-1">${t}</span>${ic('chevron-down', 'chev h-4 w-4 transition muted')}</summary><p class="mt-2 text-sm leading-relaxed">${x}</p></details>`).join('')}</div></section>
      </div><div class="min-w-0">${mine}${mesContrats}</div></div>`;
  }
  let saveTimer = null;
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-urg]'); if (!t) return;
    const a = t.dataset.urg, list = contacts();
    if (a === 'edit') { editing = !editing; if (!editing) state.life.contacts = list.filter(c => c.t.trim() || c.tel.trim()); save(); }
    else if (a === 'add') { editing = true; list.push({ id: uid(), t: S(t.dataset.value, 60), tel: '', n: '' }); save(); }
    else if (a === 'del') { state.life.contacts = list.filter(c => c.id !== t.dataset.id); save(); }
    else return;
    renderView();
    if (a === 'add') { const el = document.querySelector(`[data-urg-in="${list[list.length - 1].id}.${t.dataset.value ? 'tel' : 't'}"]`); if (el) el.focus(); }
  });
  document.addEventListener('input', e => {
    const el = e.target.closest && e.target.closest('[data-urg-in]'); if (!el) return;
    const [id, f] = el.dataset.urgIn.split('.'), c = contacts().find(x => x.id === id); if (!c || !['t', 'tel', 'n'].includes(f)) return;
    c[f] = S(el.value, f === 't' ? 60 : f === 'tel' ? 30 : 200);
    clearTimeout(saveTimer); saveTimer = setTimeout(save, 400);
  });
  return { view, NUMS, telOf, contracts, setEditing: v => { editing = !!v; } };
})();
