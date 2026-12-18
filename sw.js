const base=self.registration.scope
const version='jack-ladob-1.0-05-'+base
const url=f=>new URL(f,base).href
const shell=['index.html','manifest.json','icon-192.png','icon-512.png']
const files=[...shell,'vozes.bin','cenarios.bin','vinheta.mp4',...Array.from({length:13},(_,i)=>'fm'+i+'.mp3')]
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const c=await caches.open(version)
 await c.addAll(shell.map(f=>new Request(url(f),{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await self.clients.claim()
 for(let k of await caches.keys())if(k!==version&&k.startsWith('jack-ladob-')&&k.endsWith(base))await caches.delete(k)
})()))
const pending=new Map()
function download(f,c){
 if(!pending.has(f))pending.set(f,(async()=>{
 const r=await fetch(url(f),{cache:'no-cache'})
 if(r.status!==200)throw Error(f)
 await c.put(url(f),r)
 })().finally(()=>pending.delete(f)))
 return pending.get(f)
}
async function cached(f,r,req){
 const range=req.headers.get('range')
 if(!range||!f.endsWith('.mp3')&&!f.endsWith('.mp4'))return r
 const b=await r.blob(),parts=/^bytes=(\d*)-(\d*)$/.exec(range)
 if(!parts)return new Response(b)
 const start=parts[1]?+parts[1]:Math.max(0,b.size-Number(parts[2]))
 const end=parts[1]&&parts[2]?Math.min(+parts[2],b.size-1):b.size-1
 if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+b.size}})
 return new Response(b.slice(start,end+1),{status:206,headers:{'Content-Type':f.endsWith('.mp4')?'video/mp4':'audio/mpeg','Content-Length':String(end-start+1),'Content-Range':'bytes '+start+'-'+end+'/'+b.size,'Accept-Ranges':'bytes'}})
}
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(base))return
 const f=e.request.url.slice(base.length).split('?')[0]||'index.html'
 if(!files.includes(f))return
 const c=caches.open(version),hit=c.then(a=>a.match(url(f))).catch(()=>null)
 if(f.endsWith('.mp3')||f.endsWith('.mp4')){
 e.respondWith(hit.then(r=>r?cached(f,r,e.request):fetch(e.request)))
 e.waitUntil(hit.then(async r=>{if(!r)await download(f,await c)}).catch(()=>{}))
 }else{
 const stream=hit.then(r=>r||fetch(e.request))
 const save=stream.then(async r=>{if(!await hit&&r.status===200)await (await c).put(url(f),r.clone())}).catch(()=>{})
 e.waitUntil(save)
 e.respondWith(stream)
 }
})
self.addEventListener('message',e=>{
 if(e.data!=='offline')return
 e.waitUntil((async()=>{
 const c=await caches.open(version)
 let done=0
 for(const f of files){
 try{
 if(!await c.match(url(f)))await download(f,c)
 e.ports[0].postMessage({done:++done,total:files.length})
 }catch{e.ports[0].postMessage({error:f});break}
 }
 })())
})
