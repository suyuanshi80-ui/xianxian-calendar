/* 哲合忍耶先贤纪念日日历 Service Worker
 * 缓存策略：
 *  - /api/ 和 /private-media/ 永不缓存（管理员会话与私密经书）
 *  - 页面、manifest 使用网络优先，离线时回退缓存
 *  - 公开经书图片使用缓存优先，离线也能阅读
 */
const CACHE_NAME = 'zheherenye-calendar-v4';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './vendor/lunar.js',
  './books/manifest.json',
  './books/manifest.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // 单个资源失败不影响安装
      return Promise.all(
        CORE_ASSETS.map((url) => cache.add(url).catch(() => null))
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

function isPrivate(url) {
  return url.pathname.startsWith('/api/') ||
         url.pathname.startsWith('/private-media/');
}

function isDynamic(url) {
  return url.pathname.endsWith('/') ||
         url.pathname.endsWith('/index.html') ||
         url.pathname.endsWith('/sw.js') ||
         url.pathname.endsWith('/manifest.webmanifest') ||
         url.pathname.endsWith('/manifest.json') ||
         url.pathname.endsWith('/manifest.js');
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response && response.status === 200) {
      cache.put(request, response.clone());
    }
    return response;
  } catch (err) {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (request.mode === 'navigate') {
      const fallback = await cache.match('./index.html');
      if (fallback) return fallback;
    }
    throw err;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.status === 200) {
    cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // 管理员接口和私密图片绝不进入缓存
  if (isPrivate(url)) return;

  if (event.request.mode === 'navigate' || isDynamic(url)) {
    event.respondWith(networkFirst(event.request));
  } else {
    event.respondWith(cacheFirst(event.request).catch(() => caches.match('./index.html')));
  }
});
