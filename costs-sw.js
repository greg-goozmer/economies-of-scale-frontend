
const CACHE = 'costs-1e0ec88ffe0db8d2';
const BASE = new URL('./', self.location).pathname;
const ASSETS = ["./assets/index-D2-Hk7kL.css","./assets/index-t3ab3XNx.js","./icons/costs-192.png","./icons/costs-512.png","./index.html","./manifest.webmanifest","./media/cash_register_subscription.mp4","./media/cash_register_subscription.png","./media/coffee_beans.mp4","./media/coffee_beans.png","./media/coffee_machine_rental.mp4","./media/coffee_machine_rental.png","./media/cost-beans.svg","./media/cost-cups.svg","./media/cost-equipment.svg","./media/cost-preview.mp4","./media/default-cost.mp4","./media/default-cost.svg","./media/default_cost.mp4","./media/default_cost.png","./media/milk.mp4","./media/milk.png","./media/paper_cups.mp4","./media/paper_cups.png"];
self.addEventListener('install', event => event.waitUntil(
  caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())
));
self.addEventListener('activate', event => event.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('costs-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));
self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  // Never cache private API responses, cookie sessions or MinIO uploads.
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(BASE) ||
      url.pathname.startsWith('/api/') || url.pathname.startsWith('/s3/')) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(url.pathname);
    if (cached) {
      const range = request.headers.get('range');
      if (range) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(range);
        if (match) {
          const bytes = await cached.arrayBuffer(), size = bytes.byteLength;
          const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
          const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
          if (start > end || start >= size) return new Response(null, {status:416,headers:{'Content-Range':'bytes */'+size}});
          return new Response(bytes.slice(start, end + 1), {status:206,headers:{
            'Content-Type':cached.headers.get('Content-Type') || 'application/octet-stream',
            'Content-Range':'bytes '+start+'-'+end+'/'+size,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'
          }});
        }
      }
      return cached;
    }
    try { return await fetch(request); }
    catch (error) {
      if (request.mode === 'navigate') return await cache.match(BASE+'index.html') || Response.error();
      throw error;
    }
  })());
});
