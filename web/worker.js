// Only cache this installation's solo game. Never proxy frontier requests,
// parent sites or user data, including on a shared GitHub Pages origin.
const base=self.registration.scope
const root=new URL(base)
const prefix='ants-of-earth:'+root.pathname+':'
const version=prefix+'__VERSION__'
const assets=['index.html','app.webmanifest','mark.svg','LICENSE'].map(file=>new URL(file,base).href)

self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(version)
  await cache.addAll(assets.map(url=>new Request(url,{cache:'reload'})))
  await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==version)await caches.delete(name)
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return
  const url=new URL(event.request.url)
  url.search=''
  const key=url.href===base?assets[0]:url.href
  if(!assets.includes(key))return
  event.respondWith((async()=>{
    const cache=await caches.open(version)
    // Online sessions should see fixes on their next visit. Don't replace a
    // working cached copy with a failed response or an authentication page.
    const local=await cache.match(key)
    if(!local)return fetch(event.request)
    if(key!==assets[0])return local
    const controller=new AbortController()
    const timer=setTimeout(()=>controller.abort(),3500)
    try{
      const response=await fetch(event.request,{cache:'no-cache',signal:controller.signal})
      if(response.ok&&!response.redirected&&response.headers.get('content-type')?.includes('text/html'))return response
    }catch{}finally{clearTimeout(timer)}
    return local
  })())
})
