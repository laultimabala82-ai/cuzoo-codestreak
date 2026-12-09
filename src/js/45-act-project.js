/* Beat 'project': encadena actividades code/webcode (partes de un mismo proyecto) con un ctx hijo
   (misma técnica que el jefe), muestra "Parte i/n" y al final una tarjeta con insignia y descarga. */
(function(){
const NESTABLE = {code:1, webcode:1};
const OPEN = '<' + 'script>', CLOSE = '<' + '/script>';
const reScript = new RegExp('<\\/(' + 'script)', 'gi'), reStyle = new RegExp('<\\/(' + 'style)', 'gi');

/* HTML descargable. kind 'web': {html, css}; kind 'js': {code}, con un área de salida y una demo opcional. */
function buildProjectHTML(beat, code){
  const title = esc(beat.title || 'Mi proyecto');
  if(beat.kind === 'webjs'){
    const glue = String(beat.glue || '');
    return '<!DOCTYPE html>\n<html lang="es">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + title + '</title>\n<style>\n' +
      String(code.css || '').replace(reStyle, '<\\/$1') + '\n</style>\n</head>\n<body>\n' + String(code.html || '') + '\n' + OPEN + '\n' +
      String(code.js || '').replace(reScript, '<\\/$1') + '\n' + glue.replace(reScript, '<\\/$1') + '\n' + CLOSE + '\n</body>\n</html>\n';
  }
  if(beat.kind === 'web'){
    return '<!DOCTYPE html>\n<html lang="es">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + title + '</title>\n<style>\n' +
      String(code.css || '').replace(reStyle, '<\\/$1') + '\n</style>\n</head>\n<body>\n' + String(code.html || '') + '\n</body>\n</html>\n';
  }
  const js = String(code.code || '').replace(reScript, '<\\/$1');
  const demo = String(beat.demo || '').replace(reScript, '<\\/$1');
  return '<!DOCTYPE html>\n<html lang="es">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + title + '</title>\n' +
    '<style>body{font-family:system-ui,sans-serif;max-width:640px;margin:2rem auto;padding:0 1rem}pre{background:#f4f4f8;padding:1rem;border-radius:8px;white-space:pre-wrap}</style>\n</head>\n<body>\n<h1>' + title + '</h1>\n<pre id="salida"></pre>\n' +
    OPEN + '\nfunction salida(t){ document.getElementById("salida").textContent += String(t) + "\\n"; }\n' + js + '\n' + demo + '\n' + CLOSE + '\n</body>\n</html>\n';
}
window.buildProjectHTML = buildProjectHTML;

function downloadHTML(name, html){
  const blob = new Blob([html], {type:'text/html'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
const slug = s => String(s || 'proyecto').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'proyecto';

registerBeat('project', (beat, ctx) => {
  const root = ctx.body;
  const parts = (Array.isArray(beat.parts) ? beat.parts : []).filter(p => {
    const a = p && ACTIVITIES[p.ref];
    if(!a || !NESTABLE[a.type]){ console.warn('project: parte no válida: ' + (p && p.ref)); return false; }
    return true;
  });
  let pi = 0, allOk = true, allFirst = true, last = null, finished = false;
  const acc = {html:'', css:'', js:''};   // kind 'webjs': HTML/CSS de las partes webcode y JS de las partes code
  root.innerHTML =
    '<div class="proj">' +
      '<div class="proj-title">🧪 ' + esc(beat.title || 'Proyecto') + '</div>' +
      '<div class="proj-prog"><span class="pill" id="projCount" aria-live="polite"></span>' +
      '<div class="bar" role="progressbar" aria-label="Progreso del proyecto" aria-valuemin="0" aria-valuemax="' + parts.length + '" id="projBar"><i></i></div></div>' +
      '<div class="proj-arena" id="projArena"></div>' +
    '</div>';
  const $q = s => root.querySelector(s);
  const arena = $q('#projArena');

  function readCode(a, body, ok){
    if(a.type === 'webcode'){
      const h = body.querySelector('#edHtml textarea'), c = body.querySelector('#edCss textarea');
      return ok && h && c ? {html:h.value, css:c.value} : {html:a.solution.html, css:a.solution.css || ''};
    }
    const t = body.querySelector('textarea');
    return {code: ok && t ? t.value : a.solution};
  }
  function paint(){
    $q('#projCount').textContent = 'Parte ' + Math.min(pi + 1, parts.length) + '/' + parts.length;
    const bar = $q('#projBar');
    bar.setAttribute('aria-valuenow', String(pi));
    bar.firstChild.style.width = Math.round(pi / Math.max(1, parts.length) * 100) + '%';
  }
  function next(){
    if(pi >= parts.length) return end();
    paint();
    const a = ACTIVITIES[parts[pi].ref];
    arena.innerHTML = '';
    const body = document.createElement('div');
    body.className = 'proj-part';
    arena.appendChild(body);
    let answered = false;
    const child = {body, done:r => {
      if(answered) return; answered = true;
      const ok = !!(r && r.ok);
      cqrFromBeat(a, ok, false);
      if(!ok) allOk = false;
      if(!(r && r.firstTry)) allFirst = false;
      last = readCode(a, body, ok);
      if(a.type === 'webcode'){ acc.html = last.html; acc.css = last.css; } else acc.js = last.code;
      pi++; next();
    }};
    try { BEAT_TYPES[a.type](Object.assign({}, a), child); }
    catch(e){ console.warn('project: error en ' + parts[pi].ref, e); if(!answered){ answered = true; allOk = false; pi++; next(); } }
  }
  function end(){
    pi = parts.length; paint();
    const prev = state.projects && state.projects[beat.id];
    if(!state.projects || typeof state.projects !== 'object') state.projects = {};
    state.projects[beat.id] = {done:true, at:(prev && prev.at) || new Date().toISOString(), clean:!!(prev && prev.clean===true) || allOk, lastClean:allOk, title:String(beat.title || ''), html:''};
    try { const h = buildProjectHTML(beat, beat.kind === 'webjs' ? acc : (last || {})); if(h.length <= 61440) state.projects[beat.id].html = h; } catch(e){}
    updateCqr(); save();
    arena.innerHTML =
      '<div class="proj-end" id="projEnd" tabindex="-1">' +
        '<div class="proj-badge" aria-hidden="true">🏅</div>' +
        '<div class="proj-big">¡Proyecto terminado!</div>' +
        '<p>Insignia: <b>' + esc(beat.badge || 'Constructor') + '</b></p>' +
        (explanationFor(beat) ? '<p class="why why-txt" id="projWhy"><b>Por qué:</b> ' + cqFmt(explanationFor(beat)) + '</p>' : '') +
        (allOk ? '' : '<p class="dim">Lo terminaste con ayuda: ¡vuelve cuando quieras a hacerlo tú solo!</p>') +
        '<p class="dim">Es tuyo: descárgalo y ábrelo en cualquier navegador para enseñárselo a alguien.</p>' +
        '<button type="button" class="btn" id="projDl">⬇ Descargar mi proyecto</button>' +
        '<button type="button" class="btn btn-primary btn-block" id="projContinue">Continuar →</button>' +
      '</div>';
    const box = $q('#projEnd'); if(box) box.focus();
    $q('#projDl').onclick = () => {
      try { downloadHTML(slug(beat.id) + '.html', buildProjectHTML(beat, beat.kind === 'webjs' ? acc : (last || {}))); }
      catch(e){ console.warn('project: descarga', e); toast('No se pudo descargar', 'warn'); }
    };
    $q('#projContinue').onclick = () => {
      if(finished) return; finished = true;
      ctx.done({ok:allOk, firstTry:allOk && allFirst});
    };
  }
  if(!parts.length){ arena.innerHTML = '<p class="dim">Este proyecto aún no tiene partes.</p>'; paint(); end(); return; }
  next();
});
})();
