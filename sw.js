const key='thejack-pwa-101'
const root=self.registration.scope
const page=new URL('index.html',root).href
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll([page,'./manifest.json','./icon-192.png','./icon-512.png']))))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(e.request.method!=='GET'||!u.href.startsWith(root))return
 const file=u.href.split('?')[0]
 if(file===root||file===page){
 e.respondWith((async()=>{
 const c=await caches.open(key)
 try{const r=await fetch(e.request);if(r.ok){await c.put(page,r.clone());return r}return await c.match(page)||r}
 catch{return await c.match(page)||Response.error()}
 })())
 }else if(['manifest.json','icon-192.png','icon-512.png'].includes(file.slice(root.length))){
 e.respondWith(fetch(e.request).catch(()=>caches.open(key).then(c=>c.match(file))))
 }
})
