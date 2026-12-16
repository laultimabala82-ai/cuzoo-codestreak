/* Aprendizaje: repaso intercalado, ejemplos que se desvanecen y portafolio. */
(function(){
const DAY_MS = 86400000;

/* ---------- Ejemplos que se desvanecen ---------- */
function fadeLevel(concept){
  const m = (typeof conceptMastery==='function' && concept) ? conceptMastery(concept) : 0;
  return m < 0.25 ? 0 : m < 0.45 ? 1 : m < 0.65 ? 2 : 3;
}
window.fadeLevel = fadeLevel;
/* k pasos del ejemplo (los primeros con nota) que se ocultan para este beat. */
window.fadeForBeat = function(beat){
  try { if(typeof CQR_WARMUP_TRACKS!=='undefined' && beat && CQR_WARMUP_TRACKS[beat.track]) return 0; return fadeLevel(conceptForBeat(beat)); } catch(e){ return 0; }   // «Primeros pasos» nunca se desvanece: sus ejemplos se hashean a un concepto cualquiera del núcleo
};

/* ---------- Repaso intercalado ---------- */
const REVIEWABLE = {predict:1, trace:1};
function itemTrack(it){ return it.track || (it.q && it.q.track) || 'core'; }
function candidatesByConcept(){
  const map = {};
  const add = it => {
    const c = conceptForBeat(it.type==='q' ? it : it);
    (map[c] = map[c] || []).push(it);
  };
  ALL_QUESTIONS.forEach(q => { const c = conceptForBeat({type:'q', q}); (map[c] = map[c] || []).push(q); });
  Object.keys(ACTIVITIES).forEach(id => { const a = ACTIVITIES[id]; if(a && REVIEWABLE[a.type]) add(a); });
  return map;
}
function interleavedReview(n){
  n = Math.max(0, Math.floor(+n) || 0);
  if(!n) return [];
  const today = todayStr();
  const sm2 = state.sm2 || {};
  const cands = [], used = {};
  const push = (it, tier, key) => {
    if(used[it.id]) return;
    used[it.id] = 1;
    cands.push({it, tier, key, track:itemTrack(it)});
  };
  const itemOf = id => ACTIVITIES[id] || ALL_QUESTIONS.find(q => q.id === id);
  // 0) tarjetas SM-2 ya vistas y vencidas: las más atrasadas primero
  Object.keys(sm2).forEach(id => {
    const c = sm2[id], it0 = c && c.due <= today && c.last ? itemOf(id) : null;
    const it = it0 && !(typeof NO_REVIEW_TYPES!=='undefined' && NO_REVIEW_TYPES[it0.type]) ? it0 : null;
    if(it) push(it, 0, -dayGap(c.due, today));
  });
  // 1) conceptos con evidencia: menor dominio x frescura (más olvidado) primero
  const byC = candidatesByConcept();
  const concepts = [];
  Object.keys(state.concepts || {}).forEach(cid => {
    const e = cqrConcept(cid, false);
    if(!e || !e.last || !byC[cid]) return;
    const m = conceptMastery(cid);
    if(!(m > 0)) return;
    const days = Math.max(0, dayGap(e.last, today));
    if(days < 1) return;
    concepts.push({cid, score:m * Math.exp(-days / (e.stab > 0 ? e.stab : 1))});
  });
  concepts.sort((a, b) => a.score - b.score);
  concepts.forEach(({cid, score}) => {
    const list = byC[cid].filter(it => !used[it.id] && sm2[it.id] && sm2[it.id].last);
    if(list.length) push(list[Math.floor(Math.random() * list.length)], 1, score);
  });
  // Las tarjetas nunca vistas no se piden aquí: el repaso solo recupera lo que ya se practicó, en su orden.
  cands.sort((a, b) => a.tier - b.tier || a.key - b.key);
  const tracks = new Set(cands.map(c => c.track));
  const cap = tracks.size >= 2 ? Math.ceil(n / 2) : n;
  const picked = [], seen = {}, count = {};
  const take = c => { picked.push(c); seen[c.it.id] = 1; count[c.track] = (count[c.track] || 0) + 1; };
  for(const c of cands){ if(picked.length >= n) break; if(!count[c.track]) take(c); }
  for(const c of cands){ if(picked.length >= n) break; if(!seen[c.it.id] && (count[c.track] || 0) < cap) take(c); }
  return shuffle(picked).map(c => reviewBeat(c.it));
}
window.interleavedReview = interleavedReview;

/* ---------- Portafolio ---------- */
function portfolio(){
  const ps = state.projects && typeof state.projects === 'object' ? state.projects : {};
  const out = [];
  Object.keys(ps).forEach(id => {
    const p = ps[id];
    if(!p || !p.done) return;
    const a = ACTIVITIES[id];
    const title = String(p.title || (a && a.title) || id);
    const html = typeof p.html === 'string' && p.html ? p.html :
      '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>' + esc(title) + '</title></head><body><h1>' + esc(title) + '</h1><p>Este proyecto se terminó antes de guardar el código. Vuelve a hacerlo para añadirlo.</p></body></html>';
    out.push({id, title, html, at:p.at || ''});
  });
  out.sort((a, b) => String(a.at).localeCompare(String(b.at)));
  return out.map(o => ({id:o.id, title:o.title, html:o.html}));
}
window.portfolio = portfolio;

const attr = s => esc(s);
function exportPortfolio(){
  const list = portfolio();
  const v = typeof computeCQR==='function' ? computeCQR() : 0;
  const band = typeof cqrBand==='function' ? cqrBand(v).name : '';
  const date = new Date().toLocaleDateString('es-ES', {year:'numeric', month:'long', day:'numeric'});
  const items = list.map(p =>
    '<details open><summary>' + esc(p.title) + '</summary>' +
    '<iframe sandbox="allow-scripts" title="' + attr(p.title) + '" srcdoc="' + attr(p.html) + '"></iframe>' +
    '<details class="code"><summary>Ver el código</summary><pre>' + esc(p.html) + '</pre></details></details>').join('');
  return '<!DOCTYPE html>\n<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>Mi portafolio — CodeQuest</title>' +
    '<style>body{font-family:system-ui,sans-serif;max-width:760px;margin:0 auto;padding:1rem;color:#1b1f2a;background:#f7f8fc}' +
    'h1{margin:.2rem 0}.meta{color:#566;margin-bottom:1rem}details{background:#fff;border:1px solid #d5d9e6;border-radius:10px;padding:.6rem .8rem;margin:.8rem 0}' +
    'summary{cursor:pointer;font-weight:600}iframe{width:100%;height:320px;border:1px solid #d5d9e6;border-radius:8px;margin-top:.6rem;background:#fff}' +
    'pre{white-space:pre-wrap;word-break:break-word;background:#f0f1f7;padding:.6rem;border-radius:8px;font-size:12px}details.code{border:0;padding:0;background:none}</style></head><body>' +
    '<h1>Mi portafolio — CodeQuest</h1><p class="meta">' + (v ? 'CQR ' + v + (band ? ' · ' + esc(band) : '') + ' · ' : '') + esc(date) + '</p>' +
    (items || '<p>Aún no hay proyectos terminados. Construye tu primer proyecto en el Laboratorio y vuelve a exportar.</p>') +
    '</body></html>\n';
}
window.exportPortfolio = exportPortfolio;

function downloadPortfolio(){
  try {
    const blob = new Blob([exportPortfolio()], {type:'text/html'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'mi-portafolio-codequest.html'; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  } catch(e){ console.warn('portafolio: descarga', e); toast('No se pudo descargar', 'warn'); }
}
window.downloadPortfolio = downloadPortfolio;

window.renderPortfolioCard = function(){
  const view = document.getElementById('view-profile');
  if(!view) return;
  let card = document.getElementById('portfolioCard');
  if(!card){
    card = document.createElement('div');
    card.className = 'card sect'; card.id = 'portfolioCard';
    const log = document.getElementById('logList');
    const anchor = log && log.closest('.card');
    if(anchor) anchor.parentNode.insertBefore(card, anchor); else view.appendChild(card);
  }
  const n = portfolio().length;
  card.innerHTML = '<div class="card-title">🗂️ Mi portafolio</div>' +
    '<p class="tiny dim" style="margin-bottom:var(--sp-3)">' + (n ? 'Tienes ' + n + (n === 1 ? ' proyecto terminado' : ' proyectos terminados') + '. Descárgalos en una sola página para enseñarlos.' : 'Termina un proyecto del Laboratorio y aparecerá aquí.') + '</p>' +
    '<button type="button" class="btn" id="btnPortfolio">⬇ Descargar mi portafolio</button>';
  card.querySelector('#btnPortfolio').onclick = downloadPortfolio;
};
})();
