/* ============================================================
   EXPLICACIONES (núcleo): cómo se lee la explicación de cualquier pregunta o actividad.
   - Preguntas, bloques y retos de minijuego/Arena: `exp`.
   - Actividades (predict, bug, trace, parsons, fill, code, webcode, world, project): `why`.
   - example: `check.why` (la pregunta de comprobación).
   - boss: sus rondas son actividades (cada una con su `why`).
   `whyNot` (opcional) = { "texto de la opción": "por qué no" } (se indexa por texto: sobrevive al barajado).
   Los datos nuevos viven en 79-explain-data-*.js y se aplican con cqExplain(...).
   ============================================================ */
const EXPL_MIN = 25;
function explanationFor(item){
  if(!item || typeof item!=='object') return '';
  let t = '';
  if(item.type==='example') t = (item.check && item.check.why) || item.why || '';
  else if(item.type==='boss') t = item.why || '';
  else if(item.type==='q' && item.q) t = item.q.exp || '';
  else if(item.type==='block' && item.puzzle) t = item.puzzle.exp || '';
  else t = item.why || item.exp || '';
  return typeof t==='string' ? t.trim() : '';
}
function whyNotFor(item){
  if(!item || typeof item!=='object') return null;
  const w = item.type==='example' ? (item.check && item.check.whyNot) : (item.type==='q' && item.q ? item.q.whyNot : item.whyNot);
  return w && typeof w==='object' ? w : null;
}
/* La explicación pedía algo mejor que repetir la respuesta: se compara con la opción correcta. */
function answerTextOf(item){
  if(!item) return '';
  if(item.type==='example' && item.check) return String((item.check.opts||[])[item.check.correct]||'');
  if(item.type==='predict') return String((item.opts||[])[item.correct]||'');
  if(item.opts && item.ans!=null) return String(item.opts[item.ans]||'');
  if(item.type==='bug') return String((item.fixes||[])[item.correctFix]||'');
  return '';
}
const explNorm = s => String(s||'').toLowerCase().replace(/[^a-z0-9áéíóúñü]+/g,'');
function explanationProblem(item){
  const e = explanationFor(item);
  if(!e) return 'falta';
  if(e.length < EXPL_MIN) return 'muy corta';
  const a = explNorm(answerTextOf(item)), n = explNorm(e);
  if(a && (n===a || (n.indexOf(a)===0 && n.length < a.length+12))) return 'repite la respuesta';
  return '';
}
/* Registro de datos: { id: 'texto' } o { id: {why, whyNot} }. Solo rellena lo que falta, salvo {force:true}. */
function cqExplain(map, opts){
  const force = !!(opts && opts.force);
  Object.keys(map||{}).forEach(id=>{
    const v = map[id];
    const it = ACTIVITIES[id] || QBY_ID[id] || (typeof BLOCKS!=='undefined' && BLOCKS.find(b=>b.id===id));
    if(!it){ console.warn('explicación para id inexistente: '+id); return; }
    const o = typeof v==='string' ? {why:v} : v;
    const tgt = it.type==='example' ? (it.check||(it.check={})) : it;
    const field = (ACTIVITIES[id]) ? 'why' : 'exp';
    if(o.why && (force || !(tgt[field]||'').trim())) tgt[field] = o.why;
    if(o.whyNot) tgt.whyNot = Object.assign({}, tgt.whyNot||{}, o.whyNot);
  });
}
