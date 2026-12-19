// Shows staff alerts like any other notification, also with the Grove admin window closed.
// It keeps nothing and loads nothing: every page still comes from the server.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let m = {};
  try { m = event.data ? event.data.json() : {}; } catch { /* shown with the words below */ }
  const title = typeof m.title === 'string' ? m.title : 'Grove needs you';
  const body = typeof m.body === 'string' ? m.body : 'Open Grove admin to see what is waiting.';
  const page = typeof m.page === 'string' && /^\/[a-z]*$/.test(m.page) ? m.page : '/requests';
  event.waitUntil(Promise.all([
    self.registration.showNotification(title, {
      body, icon: '/icon-192.png', badge: '/badge.png', tag: 'grove-requests', renotify: true, requireInteraction: true, silent: false, vibrate: [300, 150, 300, 150, 300], data: { page },
    }),
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((all) => all.forEach((c) => c.postMessage({ type: 'grove-alert' }))),
  ]));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const page = event.notification.data?.page || '/requests';
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (all) => {
    const open = all[0];
    if (!open) return self.clients.openWindow(page);
    open.postMessage({ type: 'grove-open', page });
    return open.focus();
  }));
});
