const V='aycf-v8';
const SHELL=['./','./index.html','./app.js','./i18n.js','./manifest.webmanifest','./config.js','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>![V,'shared','aycf-libs'].includes(k)).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const req=e.request,url=new URL(req.url);
  // Files shared from Viber, Messenger, e-mail… (Android share menu)
  if(req.method==='POST'&&url.origin===location.origin&&url.pathname.endsWith('/share')){
    e.respondWith((async()=>{
      try{
        const fd=await req.formData();const files=fd.getAll('files').filter(f=>f&&typeof f!=='string');
        const c=await caches.open('shared');const t=Date.now();
        await Promise.all(files.map((f,i)=>c.put(new Request('./shared/'+t+'-'+i),new Response(f,{headers:{'content-type':f.type||'application/octet-stream','x-name':encodeURIComponent(f.name||('файл-'+(i+1)))}}))));
      }catch(err){}
      return Response.redirect(new URL('./?shared=1',self.registration.scope).href,303);
    })());
    return;
  }
  if(req.method!=='GET')return;
  // Libraries from CDNs: cache first (work offline after first use)
  if(/cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(url.hostname)){
    e.respondWith(caches.open('aycf-libs').then(async c=>{const hit=await c.match(req);if(hit)return hit;const r=await fetch(req);if(r.ok||r.type==='opaque')c.put(req,r.clone());return r}));
    return;
  }
  // The app itself: network first, so updates arrive; cache when offline
  if(url.origin===location.origin){
    e.respondWith(fetch(req).then(r=>{if(r.ok){const cp=r.clone();caches.open(V).then(c=>c.put(req,cp))}return r}).catch(()=>caches.match(req,{ignoreSearch:true}).then(r=>r||caches.match('./index.html'))));
  }
});
