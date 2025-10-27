const CACHE_NAME = 'scooter-nav-v2';
const urlsToCache = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

// Установка Service Worker
self.addEventListener('install', event => {
  console.log('SW: Install event');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('SW: Caching files');
        return cache.addAll(urlsToCache);
      })
      .catch(err => {
        console.log('SW: Cache error:', err);
      })
  );
  self.skipWaiting();
});

// Активация Service Worker
self.addEventListener('activate', event => {
  console.log('SW: Activate event');
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            console.log('SW: Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  return self.clients.claim();
});

// Fetch - стратегия Network First, затем Cache
self.addEventListener('fetch', event => {
  event.respondWith(
    fetch(event.request)
      .then(response => {
        // Клонируем ответ
        const responseToCache = response.clone();
        
        // Кэшируем новый ответ
        caches.open(CACHE_NAME)
          .then(cache => {
            cache.put(event.request, responseToCache);
          });
        
        return response;
      })
      .catch(() => {
        // Если сеть недоступна, берем из кэша
        return caches.match(event.request)
          .then(response => {
            if (response) {
              return response;
            }
            
            // Если в кэше тоже нет - возвращаем базовую страницу
            if (event.request.mode === 'navigate') {
              return caches.match('./index.html');
            }
            
            return new Response('Offline - resource not available', {
              status: 503,
              statusText: 'Service Unavailable'
            });
          });
      })
  );
});

// Обработчик сообщений для принудительного обновления
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Background Sync (для сохранения данных оффлайн)
self.addEventListener('sync', event => {
  if (event.tag === 'sync-markers') {
    event.waitUntil(syncMarkers());
  }
});

async function syncMarkers() {
  console.log('SW: Syncing markers...');
  // Здесь можно реализовать синхронизацию с сервером
  return Promise.resolve();
}

console.log('SW: Service Worker loaded');