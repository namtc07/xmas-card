/* Service worker cho thiep Giang sinh 3D.
   QUAN TRONG: file nay phai nam o goc thu muc thiep (canh index.html)
   thi scope moi bao phu duoc index.html. Cac duong dan duoi day tinh
   tu vi tri cua sw.js. Tang CACHE_VERSION moi khi index.html/three doi
   de nguoi dung nhan ban moi. */
'use strict';

const CACHE_VERSION = 'xmas-v10';

/* Bat buoc: thieu mot file la cai dat that bai (addAll nguyen tu). */
const CORE = [
  './',
  './index.html',
  './models-data.js',
  './CREDITS.txt',
  './three/addons/loaders/GLTFLoader.js',
  './three/addons/libs/meshopt_decoder.module.js',
  './three/addons/utils/BufferGeometryUtils.js',
  './three/three.module.min.js',
  './three/addons/geometries/RoundedBoxGeometry.js',
  './three/addons/postprocessing/EffectComposer.js',
  './three/addons/postprocessing/MaskPass.js',
  './three/addons/postprocessing/OutputPass.js',
  './three/addons/postprocessing/Pass.js',
  './three/addons/postprocessing/RenderPass.js',
  './three/addons/postprocessing/ShaderPass.js',
  './three/addons/postprocessing/UnrealBloomPass.js',
  './three/addons/shaders/CopyShader.js',
  './three/addons/shaders/LuminosityHighPassShader.js',
  './three/addons/shaders/OutputShader.js'
];

/* Tuy chon: thieu file (vd chua copy qr/ hoac icons/) khong lam hong SW. */
const OPTIONAL = [
  './index.2d.html',
  './manifest.webmanifest',
  './icons/icon.svg',
  './qr/qrcode.js',
  './fonts/fonts.css',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_VERSION);
    await cache.addAll(CORE);
    await Promise.allSettled(OPTIONAL.map((url) => cache.add(url)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE_VERSION)
      .map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // font Google... de mang xu ly
  if (req.headers.has('range')) return; // audio/video (voice note): khong cache

  /* Dieu huong trang: uu tien mang de nhan ban moi, offline thi lay ban cache. */
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        const cache = await caches.open(CACHE_VERSION);
        cache.put('./index.html', fresh.clone());
        return fresh;
      } catch (err) {
        const cache = await caches.open(CACHE_VERSION);
        return (await cache.match('./index.html', { ignoreSearch: true })) ||
               (await cache.match('./', { ignoreSearch: true })) ||
               Response.error();
      }
    })());
    return;
  }

  /* Tai nguyen cung origin: tra cache ngay, cap nhat ngam (stale-while-revalidate). */
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_VERSION);
    const cached = await cache.match(req, { ignoreSearch: true });
    const network = fetch(req).then((res) => {
      if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    }).catch(() => null);
    return cached || (await network) || Response.error();
  })());
});
