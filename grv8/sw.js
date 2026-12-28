// Takes the place of GRV8's offline copy at this address: clears it and stops.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((keys) => Promise.all(keys.filter((k) => /^grv8-/.test(k)).map((k) => caches.delete(k))))
  .then(() => self.registration.unregister())));
