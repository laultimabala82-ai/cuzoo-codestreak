boot();

// PWA: el service worker solo existe en http(s)/localhost; en file:// se omite sin error.
if('serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
  window.addEventListener('load',()=>{ navigator.serviceWorker.register('sw.js').catch(()=>{}); });
}
