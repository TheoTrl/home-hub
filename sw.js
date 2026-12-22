/* Hors ligne pour l'application installée : la page est servie depuis le réseau quand il répond
   (pour toujours avoir la dernière version), sinon depuis la copie gardée ici. */
const CACHE = 'lifehomehub-v13';
const FILES = ['life-home-hub.html', ...['base', 'stockage', 'composants', 'vues', 'habillage', 'formulaire', 'actions', 'questionnaire', 'vie', 'sport', 'habitudes', 'calendrier', 'bilan', 'urgence', 'demarrage'].map(f => `js/${f}.js`), 'manifest.webmanifest', 'icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/badge-96.png', 'hub.css', 'vendor/icones.js',
  'vendor/fonts/fonts.css', 'vendor/fonts/plus-jakarta-sans-latin.woff2', 'vendor/fonts/plus-jakarta-sans-latin-ext.woff2'];

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'lifehomehub-partage').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  // « Partager vers Home Hub » : le texte reste sur l'appareil, la page vient le chercher
  if (req.method === 'POST' && new URL(req.url).pathname.endsWith('/partage')) {
    e.respondWith((async () => {
      const f = await req.formData(), t = [...new Set(['title', 'text', 'url'].map(k => String(f.get(k) || '').trim()).filter(Boolean))].filter((x, i, l) => !l.some((y, j) => j !== i && y.includes(x))).join(' ');
      await (await caches.open('lifehomehub-partage')).put('partage', new Response(t));
      return Response.redirect(new URL('life-home-hub.html#/partage', self.registration.scope).href, 303);
    })());
    return;
  }
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.url.endsWith('/version.txt')) return; // date de la version en ligne : jamais depuis une copie
  // no-cache : le navigateur revérifie toujours le fichier auprès du serveur (sinon une ancienne version peut rester)
  // Les fichiers publiés portent un numéro tiré de leur contenu (« ?v= ») : une page neuve ne peut pas recevoir d'anciens scripts, sauf hors ligne
  const kept = () => caches.match(req), any = () => kept().then(r => r || caches.match(req, { ignoreSearch: true }));
  const net = fetch(req, { cache: 'no-cache' }).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(async c => { await c.put(req, copy); const p = new URL(req.url).pathname; for (const k of await c.keys()) if (k.url !== req.url && new URL(k.url).pathname === p) c.delete(k); }); }
    return res;
  });
  // polices et images de l'icône : tout de suite depuis la copie gardée ici, rafraîchie derrière pour la fois suivante
  if (/\/(vendor\/fonts|icons)\//.test(req.url)) { net.catch(() => {}); e.respondWith(any().then(r => r || net)); return; }
  // réseau lent (téléphone) : au bout de 2,5 secondes, la copie gardée ici prend le relais
  const slow = new Promise(r => setTimeout(r, 2500)).then(kept).then(c => c || net);
  e.respondWith(Promise.race([net, slow]).catch(() => any().then(r => r || caches.match('life-home-hub.html'))));
});
/* Notification du matin, envoyée par le dépôt de données même hub fermé */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch (err) { /* message vide : on affiche quand même quelque chose */ }
  e.waitUntil(self.registration.showNotification(d.titre || 'Home Hub', { body: d.corps || 'Ouvre le hub pour voir ce qui t’attend.', icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', tag: 'lifehomehub-daily', lang: 'fr', data: { hash: d.lien || '#/semaine' } }));
});
/* Clic sur une notification : on ramène le hub au premier plan, sinon on l'ouvre */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL('life-home-hub.html' + ((e.notification.data && e.notification.data.hash) || ''), self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => (cs.length ? cs[0].focus().then(c => (c && c.navigate ? c.navigate(url).catch(() => c) : c)) : self.clients.openWindow(url))));
});
