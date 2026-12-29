// O app abre sempre da cópia guardada (rápido e sem internet). Quando VERSAO muda, tudo é baixado de novo de uma vez e aparece o aviso para atualizar.
const VERSAO='4',C='financas-app-v'+VERSAO,OCR='financas-ocr-1',CHEGOU='financas-recebidas';
const ARQ=['./','index.html','app.css','app.js','dados.js','sync.js','graficos.js','tema.js','icones.js','leitura.js','importar.js','firebase-config.js','manifest.webmanifest','modelo-importacao.xlsx','fonts/bricolage.woff2','fonts/figtree.woff2','icons/icon-192.png','icons/icon-512.png','vendor/firebase-app.js','vendor/firebase-auth.js','vendor/firebase-firestore.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(ARQ.map(a=>new Request(a,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('financas-app-')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(u.origin!==location.origin)return;
  // imagem recebida pelo botão Compartilhar do celular
  if(e.request.method==='POST'&&u.pathname.endsWith('/compartilhar'))return e.respondWith((async()=>{
    try{const f=(await e.request.formData()).getAll('imagem').filter(x=>x.size),c=await caches.open(CHEGOU);
      await Promise.all(f.map((x,i)=>c.put(`./recebida-${Date.now()}-${i}`,new Response(x,{headers:{'content-type':x.type||'image/jpeg','x-nome':encodeURIComponent(x.name||''),'x-data':String(x.lastModified||Date.now())}}))))}catch{}
    return Response.redirect('./?ler',303)})());
  if(e.request.method!=='GET')return;
  if(u.pathname.includes('/vendor/ocr/'))return e.respondWith((async()=>{const c=await caches.open(OCR),g=await c.match(e.request);if(g)return g;const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r})());
  e.respondWith((async()=>{const c=await caches.open(C),g=await c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true});return g||fetch(e.request)})());
});
