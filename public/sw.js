// public/sw.js — Service Worker

self.addEventListener('install', (e) => {
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(clients.claim());
});

// Handle incoming push notifications (fired from server)
self.addEventListener('push', (e) => {
  const data = e.data?.json() ?? {};
  const title = data.title || 'Hydrate 💧';
  const options = {
    body: data.body || 'Time to drink some water!',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: 'hydrate-reminder',       // replaces previous notif instead of stacking
    renotify: true,
    vibrate: [200, 100, 200],
    actions: [
      { action: 'log', title: '+ Log Water' },
      { action: 'dismiss', title: 'Dismiss' },
    ],
    data: { url: '/' },
  };
  e.waitUntil(self.registration.showNotification(title, options));
});

// Handle notification click
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  if (e.action === 'dismiss') return;
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      if (list.length > 0) return list[0].focus();
      return clients.openWindow('/');
    })
  );
});
