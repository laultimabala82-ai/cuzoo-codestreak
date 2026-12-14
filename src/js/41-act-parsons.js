/* Actividad Parsons: ordenar líneas de código con sangría real */
(function(){
const MAX_INDENT = 4;

registerBeat('parsons', (beat, {body, done}) => {
  const n = beat.lines.length;
  // ítems por índice (identidad): 0..n-1 líneas correctas, n.. distractores
  const items = beat.lines.map((l,i) => ({id:i, t:l.t, dis:false}))
    .concat((beat.distractors||[]).map((t,j) => ({id:n+j, t, dis:true})));
  const shuffle = a => { for (let i=a.length-1;i>0;i--) { const j=Math.floor(Math.random()*(i+1)); const t=a[i]; a[i]=a[j]; a[j]=t; } return a; };
  let pool = items.map(it => it.id);
  if (pool.length > 1) {
    const isCorrectOrder = a => a.every((v,i) => v===i);
    for (let k=0; k<30; k++) { shuffle(pool); if (!isCorrectOrder(pool)) break; }
    if (isCorrectOrder(pool)) pool.push(pool.shift());
  }
  let sol = [];            // [{id, indent}]
  let failures = 0, hinted = false, finished = false, checkedClean = false;

  body.innerHTML =
    '<h3 class="q-stem">'+esc(beat.goal||'Ordena el código')+'</h3>' +
    '<p class="pz-help dim">Toca una línea para colocarla. Usa ◀ ▶ para la sangría. Con el foco en una línea colocada: flechas ↑↓ reordenan, ←→ cambian la sangría y Enter la devuelve.</p>' +
    '<div class="pz-zone-t">Líneas disponibles</div><div class="pz-pool" id="pzPool"></div>' +
    '<div class="pz-zone-t">Tu solución</div><div class="pz-sol" id="pzSol" aria-label="Solución"></div>' +
    '<div class="fb" id="pzMsg" role="status" aria-live="polite"></div>' +
    '<div class="row act-actions" style="margin-top:12px;gap:8px">' +
    (beat.hint ? '<button class="btn" id="pzHint" type="button">💡 Pista</button>' : '') +
    '<button class="btn btn-primary btn-block" id="pzCheck" type="button">Comprobar</button></div>';
  const poolEl = body.querySelector('#pzPool'), solEl = body.querySelector('#pzSol'), msg = body.querySelector('#pzMsg');
  const text = id => items[id].t;

  function setMsg(cls, html) { msg.className = 'fb show' + (cls ? ' '+cls : ''); msg.innerHTML = html; }
  function clearMsg() { msg.className = 'fb'; msg.innerHTML = ''; }
  function changed() { checkedClean = false; clearMsg(); }

  function render(focus) {
    poolEl.innerHTML = pool.map(id =>
      '<button type="button" class="pz-line pz-pl" data-id="'+id+'">'+esc(text(id))+'</button>').join('') ||
      '<span class="dim pz-empty">(vacío)</span>';
    solEl.innerHTML = sol.map((s,i) =>
      '<div class="pz-row" data-pos="'+i+'" data-indent="'+s.indent+'">' +
        '<button type="button" class="pz-ind pz-l" aria-label="Menos sangría"'+(s.indent<=0?' disabled':'')+'>◀</button>' +
        '<button type="button" class="pz-line" data-id="'+s.id+'" style="padding-left:'+(12+s.indent*20)+'px">' +
          esc(text(s.id))+'</button>' +
        '<button type="button" class="pz-ind pz-r" aria-label="Más sangría"'+(s.indent>=MAX_INDENT?' disabled':'')+'>▶</button>' +
      '</div>').join('') || '<span class="dim pz-empty">Toca líneas arriba para colocarlas aquí</span>';
    if (focus != null) {
      const el = solEl.querySelector('.pz-row[data-pos="'+focus.pos+'"] '+(focus.sel||'.pz-line'));
      if (el && !el.disabled) el.focus();
      else { const l = solEl.querySelector('.pz-row[data-pos="'+focus.pos+'"] .pz-line'); if (l) l.focus(); }
    }
  }

  poolEl.addEventListener('click', e => {
    const b = e.target.closest('.pz-line'); if (!b || finished) return;
    const id = +b.dataset.id;
    pool.splice(pool.indexOf(id), 1);
    sol.push({id, indent:0});
    changed(); render();
  });
  solEl.addEventListener('click', e => {
    if (finished) return;
    const row = e.target.closest('.pz-row'); if (!row) return;
    const pos = +row.dataset.pos;
    const ind = e.target.closest('.pz-ind');
    if (ind) {
      const d = ind.classList.contains('pz-r') ? 1 : -1;
      sol[pos].indent = Math.max(0, Math.min(MAX_INDENT, sol[pos].indent + d));
      changed(); render({pos, sel: ind.classList.contains('pz-r') ? '.pz-r' : '.pz-l'}); return;
    }
    if (e.target.closest('.pz-line')) {
      const [s] = sol.splice(pos, 1);
      pool.push(s.id);
      changed(); render();
    }
  });
  solEl.addEventListener('keydown', e => {
    if (finished) return;
    const lineBtn = e.target.closest('.pz-line'); if (!lineBtn) return;
    const row = lineBtn.closest('.pz-row'); if (!row) return;
    const pos = +row.dataset.pos;
    let handled = true;
    if (e.key === 'ArrowUp' && pos > 0) { [sol[pos-1], sol[pos]] = [sol[pos], sol[pos-1]]; changed(); render({pos:pos-1}); }
    else if (e.key === 'ArrowDown' && pos < sol.length-1) { [sol[pos+1], sol[pos]] = [sol[pos], sol[pos+1]]; changed(); render({pos:pos+1}); }
    else if (e.key === 'ArrowLeft') { sol[pos].indent = Math.max(0, sol[pos].indent-1); changed(); render({pos}); }
    else if (e.key === 'ArrowRight') { sol[pos].indent = Math.min(MAX_INDENT, sol[pos].indent+1); changed(); render({pos}); }
    else handled = (e.key === 'ArrowUp' || e.key === 'ArrowDown');
    if (handled) e.preventDefault();
    // Enter lo gestiona el click nativo del botón (devuelve la línea al grupo)
  });

  const hintBtn = body.querySelector('#pzHint');
  if (hintBtn) hintBtn.onclick = () => {
    hinted = true;
    setMsg('', '<b>💡 Pista:</b> ' + esc(beat.hint));
  };

  body.querySelector('#pzCheck').onclick = () => {
    if (finished) return;
    if (!sol.length) { setMsg('bad', 'Coloca primero algunas líneas en tu solución.'); return; }
    if (checkedClean) return;              // doble clic sin cambios: no cuenta otro intento
    let bad = -1, reason = '';
    for (let i=0; i<sol.length; i++) {
      const it = items[sol[i].id], exp = beat.lines[i];
      if (it.dis) { bad = i; reason = 'dis'; break; }
      // línea con grupo: vale cualquier orden de las líneas del mismo grupo (declaraciones independientes)
      const own = beat.lines[sol[i].id];
      const sameGroup = exp && exp.group != null && own && own.group === exp.group;
      if (!exp || (it.t !== exp.t && !sameGroup)) { bad = i; reason = 'text'; break; }
      if (sol[i].indent !== exp.indent) { bad = i; reason = 'indent'; break; }
    }
    if (bad < 0 && sol.length < n) { bad = sol.length - 1; reason = 'missing'; }
    solEl.querySelectorAll('.pz-row').forEach(r => { r.classList.remove('pz-bad'); const m = r.querySelector('.pz-mark'); if (m) m.remove(); });
    if (bad < 0) {
      finished = true;
      body.querySelectorAll('button').forEach(b => { b.disabled = true; });
      setMsg('ok', '<b>✓ ¡Correcto!</b>');
      const fin = () => done({ok:true, firstTry: failures === 0, hintsUsed: hinted});
      if (cqWhyLegacy()) { fin(); return; }
      const host = document.createElement('div'); host.id = 'pzWhy'; msg.after(host);
      cqWhyMount(host, {item:beat, ok:true, first:failures === 0 && !hinted, answer:''}, fin);
      return;
    }
    failures++; checkedClean = true;
    if (failures === 1) cqRecordMistake(beat);
    const row = solEl.querySelector('.pz-row[data-pos="'+bad+'"]');
    row.classList.add('pz-bad');
    const mk = document.createElement('span'); mk.className = 'pz-mark'; mk.textContent = '✗'; mk.setAttribute('aria-hidden','true');
    row.insertBefore(mk, row.firstChild);
    const num = bad + 1;
    const why = reason === 'dis' ? 'esta línea sobra: no forma parte de la solución.'
      : reason === 'indent' ? 'el orden va bien, pero la sangría de esta línea no es correcta.'
      : reason === 'missing' ? 'faltan líneas después de esta.'
      : 'esta línea no va en esta posición.';
    setMsg('bad', '<b>✗ Aún no.</b> Revisa la línea '+num+': '+why);
    if (failures >= 3 && !body.querySelector('#pzSol2')) {   // tras 3 comprobaciones fallidas: ver la solución y seguir, sin castigo
      const row2 = document.createElement('div'); row2.className = 'row act-actions'; row2.style.marginTop = '10px';
      row2.innerHTML = '<button type="button" class="btn" id="pzSol2">Ver solución</button>';
      msg.after(row2);
      row2.querySelector('#pzSol2').onclick = () => {
        finished = true; row2.remove();
        body.querySelectorAll('button').forEach(b => { b.disabled = true; });
        const txt = beat.lines.map(l => '  '.repeat(l.indent||0) + l.t).join('\n');
        setMsg('', '<b>Solución</b><pre class="code-sol">'+esc(txt)+'</pre>');
        const host = document.createElement('div'); host.id = 'pzWhy'; msg.after(host);
        cqWhyMount(host, {item:beat, ok:false, answer:''}, () => done({ok:false, firstTry:false, hintsUsed:hinted}));
      };
    }
  };

  render();
});
})();
