boot();

// PWA: el service worker solo existe en http(s)/localhost; en file:// se omite sin error.
if('serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
  window.addEventListener('load',()=>{ navigator.serviceWorker.register('sw.js').catch(()=>{}); });
}

/* Atajos del manifest (#play, #map): enrutado mínimo por hash al arrancar y al cambiar. */
function routeHash(){
  const v = String(location.hash||'').replace(/^#/,'');
  if(v==='play' || v==='map') go(v);
}
routeHash();
addEventListener('hashchange', routeHash);
