/* 记账 HTML v4 版离线缓存（service worker）
 * 只缓存同源的 index.html（单文件应用唯一资源），cache-first 策略。
 * 注册失败（如 file:// 打开）时调用方静默处理，不影响正常使用。 */
'use strict';

var CACHE = 'jizhang-v14';
var PRECACHE = ['./index.html', './'];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) { return cache.addAll(PRECACHE); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys
          .filter(function (key) { return key !== CACHE; })
          .map(function (key) { return caches.delete(key); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  var url = new URL(event.request.url);
  // 只处理同源请求；跨域资源（如截图 OCR 的 CDN）不拦截、不缓存
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then(function (cached) {
      if (cached) return cached;
      return fetch(event.request).then(function (resp) {
        if (resp && resp.ok) {
          var copy = resp.clone();
          caches.open(CACHE).then(function (cache) {
            cache.put(event.request, copy);
          });
        }
        return resp;
      }).catch(function () {
        // 断网且缓存未命中时，导航请求回退到缓存的首页
        return caches.match('./index.html');
      });
    })
  );
});
