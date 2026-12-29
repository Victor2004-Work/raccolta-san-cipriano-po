// A ogni modifica dell'app va aumentato il numero in CACHE: i telefoni scaricano tutto e si aggiornano da soli.
// Offline: risponde subito dalla copia salvata e intanto la aggiorna per l'apertura successiva.
const PREFISSO = 'raccolta-';
const CACHE = `${PREFISSO}v3`;
const FILE = [
  './', 'stile.css', 'tema.js', 'app.js', 'logica.js', 'calendar.json', 'manifest.webmanifest',
  'font/atkinson.woff2', 'icone/bidone-180.png', 'icone/bidone-192.png', 'icone/bidone-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILE.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    // Il dominio è condiviso con altri siti: tocca solo le proprie copie.
    const vecchie = (await caches.keys()).filter(n => n.startsWith(PREFISSO) && n !== CACHE);
    await Promise.all(vecchie.map(n => caches.delete(n)));
    await self.clients.claim();
    if (!vecchie.length) return;
    // Era un aggiornamento: ricarica le pagine aperte, così si vede subito la versione nuova.
    // Senza attendere: la navigazione aspetta la fine di questa attivazione.
    for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {});
  })());
});

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const chiave = request.mode === 'navigate' ? self.registration.scope : request.url;
  const rete = caches.open(CACHE).then(async c => {
    const risposta = await fetch(chiave, { cache: 'no-cache' });
    if (risposta.ok) await c.put(chiave, risposta.clone());
    return risposta;
  });
  e.waitUntil(rete.catch(() => {}));
  e.respondWith(caches.open(CACHE).then(c => c.match(chiave)).then(copia => copia ?? rete));
});
