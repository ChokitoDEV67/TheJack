const root=self.registration.scope
const key='thejack-pwa-101'
const page=new URL('index.html',root).href
const assets=['manifest.json','icon-192.png','icon-512.png'].map(x=>new URL(x,root).href)
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(key)
 if(!await cache.match(page))await cache.add(page)
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
async function refresh(url,cache){
 const ctrl=new AbortController()
 const timer=setTimeout(()=>ctrl.abort(),15000)
 try{
  const response=await fetch(url,{cache:'no-cache',signal:ctrl.signal})
  if(response.ok)await cache.put(url,response)
 }finally{clearTimeout(timer)}
}
self.addEventListener('fetch',e=>{
 const url=e.request.url.split('?')[0]
 if(e.request.method!=='GET'||!(url===root||url===page||assets.includes(url)))return
 const target=url===root?page:url
 const cache=caches.open(key)
 const hit=cache.then(c=>c.match(target)).catch(()=>null)
 e.respondWith(hit.then(r=>r||fetch(e.request)))
 e.waitUntil(cache.then(c=>refresh(target,c)).catch(()=>{}))
})
