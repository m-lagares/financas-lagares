// Rede primeiro (para pegar versões novas), cópia guardada quando estiver sem internet ou lento.
const C='financas-app-2',ARQ=['./','index.html','app.css','app.js','dados.js','sync.js','graficos.js','tema.js','icones.js','firebase-config.js','manifest.webmanifest','fonts/bricolage.woff2','fonts/figtree.woff2','icons/icon-192.png','icons/icon-512.png','vendor/firebase-app.js','vendor/firebase-auth.js','vendor/firebase-firestore.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(ARQ)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('financas-app-')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith((async()=>{
    const c=await caches.open(C),g=await c.match(e.request,{ignoreSearch:true});
    const rede=fetch(e.request).then(r=>{if(r.ok)c.put(e.request.mode==='navigate'?'./':e.request,r.clone());return r});
    if(!g)return rede;
    rede.catch(()=>{});
    return Promise.race([rede.catch(()=>g),new Promise(ok=>setTimeout(()=>ok(g),2500))]);
  })());
});
