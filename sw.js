// The fallback is a public shell with no session, private HTML or API data.
const CACHE = 'yfit-v28-1';
const shell=['/offline/',...['app.js','app.css','body.js','exercise-view.js','pose-view.js','equipment.js','motions.js','athlete.js','rig.js','surface.js','athlete.bin','vendor/three.module.min.js','anatomy.js','routines.js','workouts.js','rest.js','preferences.js','i18n.js','progress.js','offline.js',
  'icons.js','fonts/DMSans.ttf','fonts/Barlow.ttf','athlete.webp','mark.svg','yfit.webmanifest',
  'icon-180.png','icon-192.png','icon-512.png'].map(file=>'/static/'+file)];
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(shell.map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys()){
    if(name.startsWith('yfit-')&&name!==CACHE)await caches.delete(name);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==location.origin)return;
  if(request.mode==='navigate'&&url.pathname==='/'){
    event.respondWith(fetch(request).catch(()=>caches.match('/offline/')));
  }else if(url.pathname.startsWith('/static/')){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      const cached=await cache.match(request);
      if(cached)return cached;
      const response=await fetch(request);
      if(response.ok)await cache.put(request,response.clone());
      return response;
    })());
  }
});
