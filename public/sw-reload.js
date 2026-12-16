// Part of the service worker. The version installed before serves one last page from its cache: once the new one takes
// over, the open pages reload, so a returning visitor gets the new version right away.
let updating = false;
self.addEventListener('install', () => { updating = !!self.registration.active; });
self.addEventListener('activate', (event) => {
  if (!updating) return;
  event.waitUntil((async () => {
    await self.clients.claim();
    // Not awaited: the pages load through this worker, which has to finish activating first.
    for (const page of await self.clients.matchAll({ type: 'window' })) void page.navigate(page.url);
  })());
});
