/* Accesibilidad (V10, hallazgo del simulador): con un reto o una hoja abiertos, Tab se escapaba al mapa que queda detrás.
   Mientras #overlay está abierto, el resto de la página se marca `inert` (sin foco ni clics); las capas propias (minijuegos, taller,
   descansos, avisos, Hiperfoco) quedan fuera de esa regla y siguen funcionando. */
(function(){
const ov = document.getElementById('overlay');
if(!ov || typeof MutationObserver === 'undefined') return;
const KEEP = '.overlay,.mg-overlay,.ws-overlay,.toast-wrap,#hfDock,#sessCard,#varCard,[data-ay],#blockBreak,#tourOverlay,script,style,svg,link';
function sync(){
  const on = ov.classList.contains('on');
  Array.from(document.body.children).forEach(el=>{
    if(el === ov || el.matches(KEEP)) return;
    if(on){ if(!el.hasAttribute('inert')){ el.setAttribute('inert', ''); el.dataset.cqInert = '1'; } }
    else if(el.dataset.cqInert){ el.removeAttribute('inert'); delete el.dataset.cqInert; }
  });
}
new MutationObserver(sync).observe(ov, {attributes:true, attributeFilter:['class']});
sync();
})();
