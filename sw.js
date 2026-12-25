const CACHE_VERSION = 'wird-shell-v21';
const APP_SHELL = ['./','./index.html','./style.css','./app.css','./redesign.css?v=15','./features.css','./wird-quran.css?v=3','./fonts.css','./polish.css?v=4','./design.css','./script.js?v=6','./motion.js','./features.js?v=3','./wird-quran.js?v=18','./manifest.json?v=6','./favicon-v2.svg?v=1','./icons/app-icon.svg?v=5','./icons/app-icon.svg?v=7','./icons/notification-badge.svg?v=1'];
const APP_SHELL_PATHS = APP_SHELL.map(path => new URL(path, self.location).pathname);
const API_HOSTS = new Set(['api.aladhan.com','api.alquran.cloud','fonts.googleapis.com','fonts.gstatic.com']);
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE_VERSION).then(cache=>cache.addAll(APP_SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('wird-')&&key!==CACHE_VERSION).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
async function networkFirst(request,fallback){
 try{const response=await fetch(request);if(response&&response.ok){const cache=await caches.open(CACHE_VERSION);await cache.put(fallback||request,response.clone());}return response;}
 catch(error){const cached=await caches.match(fallback||request);if(cached)return cached;throw error;}
}
async function staleWhileRevalidate(request){
 const cache=await caches.open(CACHE_VERSION),cached=await cache.match(request);
 const update=fetch(request).then(response=>{if(response&&response.ok&&response.type!=='opaque')cache.put(request,response.clone());return response;}).catch(()=>null);
 return cached||await update||Response.error();
}
self.addEventListener('fetch',event=>{
 const request=event.request;if(request.method!=='GET'||request.headers.has('range'))return;
 const url=new URL(request.url);
 if(url.origin===self.location.origin){
  if(request.mode==='navigate'){event.respondWith(networkFirst(request,'./index.html'));return;}
  if(APP_SHELL_PATHS.includes(url.pathname)){event.respondWith(staleWhileRevalidate(request));return;}
 }
 if(API_HOSTS.has(url.hostname))event.respondWith(staleWhileRevalidate(request));
});
