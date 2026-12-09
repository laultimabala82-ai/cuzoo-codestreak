boot();

// PWA: el service worker solo existe en http(s)/localhost; en file:// se omite sin error.
// En un iframe con sandbox sin allow-same-origin (p. ej. la vista previa de Claude) el solo
// hecho de leer navigator.serviceWorker lanza SecurityError: se captura y se sigue sin PWA.
try{
  if(/^https?:$/.test(location.protocol) && 'serviceWorker' in navigator){
    const sw = navigator.serviceWorker;
    window.addEventListener('load',()=>{ try{ sw.register('sw.js').catch(()=>{}); }catch(e){} });
  }
}catch(e){ /* sin service worker: la app funciona igual */ }

/* Atajos del manifest (#play, #map): enrutado mínimo por hash al arrancar y al cambiar. */
function routeHash(){
  const v = String(location.hash||'').replace(/^#/,'');
  if(v==='play' || v==='map') go(v);
}
routeHash();
addEventListener('hashchange', routeHash);
