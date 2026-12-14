/* Actividades de arreglo: cazabugs (bug) y completar huecos (fill) */
(function(){
const norm = s => String(s).replace(/\s+/g,'').toLowerCase();

registerBeat('bug', (beat, {body, done}) => {
  let misses = 0, stage = 'line', finished = false;
  const fixOrder = permOrder(beat.fixes.length);
  body.innerHTML =
    '<h3 class="q-stem">'+esc(beat.goal||'Encuentra el bug')+'</h3>' +
    '<p class="dim" id="bugHelp">Toca la línea que tiene el error.</p>' +
    '<div class="bug-code" role="group" aria-label="Código">' +
      beat.lines.map((l,i) => '<button type="button" class="bug-line" data-i="'+i+'"><span class="bug-n">'+(i+1)+'</span><span class="bug-t">'+esc(l)+'</span></button>').join('') +
    '</div><div id="bugFixes"></div>' +
    '<div class="fb" id="bugMsg" role="status" aria-live="polite"></div>';
  const msg = body.querySelector('#bugMsg'), fixesEl = body.querySelector('#bugFixes'), help = body.querySelector('#bugHelp');
  const setMsg = (cls, html) => { msg.className = 'fb show' + (cls ? ' '+cls : ''); msg.innerHTML = html; };

  /* Tras 3 fallos: ver la solución y seguir (cuenta como no resuelto, sin castigo). */
  function offerSolution(){
    if (finished || misses < 3 || body.querySelector('#bugSol')) return;
    const row = document.createElement('div'); row.className = 'row act-actions'; row.style.marginTop = '10px';
    row.innerHTML = '<button type="button" class="btn" id="bugSol">Ver solución</button>';
    msg.after(row);
    row.querySelector('#bugSol').onclick = () => {
      finished = true; row.remove();
      body.querySelectorAll('.bug-line,.bug-fix').forEach(x => { x.disabled = true; });
      const bl = body.querySelector('.bug-line[data-i="'+beat.bugLine+'"]'); if (bl) bl.classList.add('bug-sel');
      fixesEl.innerHTML = '';
      setMsg('', '<b>Solución</b><pre class="code-sol">'+esc(beat.lines[beat.bugLine])+'\n→ '+esc(beat.fixes[beat.correctFix])+'</pre>');
      const host = document.createElement('div'); host.id = 'bugWhy'; msg.after(host);
      cqWhyMount(host, {item:beat, ok:false}, () => done({ok:false, firstTry:false}));
    };
  }
  body.querySelector('.bug-code').addEventListener('click', e => {
    const b = e.target.closest('.bug-line'); if (!b || finished || stage !== 'line') return;
    const i = +b.dataset.i;
    if (i !== beat.bugLine) {
      if (++misses === 1) cqRecordMistake(beat);
      b.classList.add('bug-bad');
      setMsg('bad', '✗ No es esa línea. Sigue buscando.');
      offerSolution();
      return;
    }
    stage = 'fix';
    b.classList.add('bug-sel');
    body.querySelectorAll('.bug-line').forEach(x => { x.disabled = true; });
    help.textContent = 'Encontraste la línea. ¿Cuál es la corrección correcta?';
    setMsg('', '');
    msg.className = 'fb';
    fixesEl.innerHTML = '<div class="bug-fixes" role="group" aria-label="Correcciones">' +
      fixOrder.map(k => '<button type="button" class="btn bug-fix" data-k="'+k+'">'+esc(beat.fixes[k])+'</button>').join('') + '</div>';
    const first = fixesEl.querySelector('.bug-fix'); if (first) first.focus();
  });
  fixesEl.addEventListener('click', e => {
    const b = e.target.closest('.bug-fix'); if (!b || finished || stage !== 'fix') return;
    const k = +b.dataset.k;
    if (k !== beat.correctFix) {
      if (++misses === 1) cqRecordMistake(beat, beat.fixes[k]);
      b.disabled = true; b.classList.add('bug-bad');
      setMsg('bad', '✗ Esa corrección no arregla el error. Prueba otra.');
      offerSolution();
      return;
    }
    finished = true;
    body.querySelectorAll('.bug-fix,.bug-line').forEach(x => { x.disabled = true; });
    b.classList.add('bug-ok');
    setMsg('ok', '<b>✓ ¡Bug arreglado!</b>');
    const host = document.createElement('div'); host.id = 'bugWhy'; msg.after(host);
    cqWhyMount(host, {item:beat, ok:true, first:misses === 0}, () => done({ok:true, firstTry: misses === 0}));
  });
});

registerBeat('fill', (beat, {body, done}) => {
  const parts = String(beat.template).split('___');
  const nb = parts.length - 1;
  let attempts = 0, fails = 0, hinted = false, finished = false, busy = false;
  let html = '<pre class="fill-code" aria-label="Código con huecos">';
  for (let i=0; i<parts.length; i++) {
    html += esc(parts[i]);
    if (i < nb) html += '<input class="fill-in" type="text" data-i="'+i+'" aria-label="Hueco '+(i+1)+'" autocomplete="off" autocapitalize="off" spellcheck="false" size="8">';
  }
  html += '</pre>';
  const hints = (beat.blanks||[]).map((b,i) => b && b.hint ? '<button type="button" class="btn fill-hint" id="fillHint'+i+'" data-i="'+i+'">💡 Pista'+(nb>1?' '+(i+1):'')+'</button>' : '').join('');
  body.innerHTML =
    '<h3 class="q-stem">'+esc(beat.goal||'Completa el código')+'</h3>' + html +
    '<div class="fb" id="fillMsg" role="status" aria-live="polite"></div>' +
    '<div class="row act-actions" style="margin-top:12px;gap:8px;flex-wrap:wrap">'+hints+
    '<button class="btn btn-primary btn-block" id="fillCheck" type="button">Comprobar</button></div><div id="fillEnd"></div>';
  const msg = body.querySelector('#fillMsg'), btn = body.querySelector('#fillCheck');
  const inputs = [...body.querySelectorAll('.fill-in')];
  const setMsg = (cls, h) => { msg.className = 'fb show' + (cls ? ' '+cls : ''); msg.innerHTML = h; };

  body.querySelectorAll('.fill-hint').forEach(h => h.onclick = () => {
    hinted = true;
    setMsg('', '<b>💡 Pista:</b> ' + esc(beat.blanks[+h.dataset.i].hint));
  });
  inputs.forEach(inp => inp.addEventListener('keydown', e => { if (e.key === 'Enter') btn.click(); }));

  function tutorNote(code, error, results){
    let t = null;
    try { t = window.explainError && window.explainError({ code, error, results, lang: 'js', track: beat.track, errorNotes: beat.errorNotes }); } catch (e) {}
    if (t) msg.insertAdjacentHTML('beforeend', '<div class="tutor-box" id="tutorBox" role="note" aria-live="polite"><b>Pista del tutor: '+esc(t.title)+'</b><p>'+esc(t.why)+'</p><p><b>Prueba esto:</b> '+esc(t.tryThis)+'</p></div>');
  }
  btn.onclick = async () => {
    if (finished || busy) return;
    const vals = inputs.map(i => i.value);
    inputs.forEach(i => i.classList.remove('bad','good'));
    const empty = vals.map((v,i) => v.trim() ? -1 : i).filter(i => i >= 0);
    if (empty.length) {
      empty.forEach(i => inputs[i].classList.add('bad'));
      setMsg('bad', 'Rellena todos los huecos antes de comprobar.');
      inputs[empty[0]].focus();
      return;
    }
    busy = true; btn.disabled = true;
    attempts++;
    let failed = true;
    try {
      const wrong = vals.map((v,i) => {
        const acc = (beat.blanks[i] && beat.blanks[i].accept) || [];
        return acc.some(a => norm(a) === norm(v)) ? -1 : i;
      }).filter(i => i >= 0);
      if (wrong.length) {
        wrong.forEach(i => inputs[i].classList.add('bad'));
        inputs.forEach((x,i) => { if (!wrong.includes(i)) x.classList.add('good'); });
        setMsg('bad', '✗ Aún no. Revisa '+(wrong.length>1?'los huecos ':'el hueco ')+wrong.map(i=>i+1).join(', ')+'.');
        return;
      }
      if (beat.tests && beat.tests.length) {
        let code = parts[0];
        for (let i=0; i<nb; i++) code += vals[i].trim() + parts[i+1];
        const r = await runJS(code, {tests: beat.tests.map(t => ({name:t.call, call:t.call, want:t.want}))});
        if (!r.ok) {
          setMsg('bad', r.timedOut ? '✗ El código tardó demasiado en ejecutarse.' : '✗ El código da error: '+esc(r.error||''));
          tutorNote(code, r.timedOut ? 'timeout' : (r.error||'error'), []);
          return;
        }
        const failed = r.results.filter(x => !x.pass);
        if (failed.length) {
          const f = failed[0];
          setMsg('bad', '✗ La prueba <code>'+esc(f.name)+'</code> falla: esperaba <code>'+esc(JSON.stringify(f.want))+'</code> y obtuve <code>'+esc(f.gotText!==undefined?f.gotText:JSON.stringify(f.got))+'</code>.');
          tutorNote(code, null, r.results);
          return;
        }
      }
      failed = false;
      finished = true;
      inputs.forEach(x => { x.classList.add('good'); x.disabled = true; });
      body.querySelectorAll('button').forEach(b => { b.disabled = true; });
      setMsg('ok', '<b>✓ ¡Correcto!</b>');
      const fin = () => done({ok:true, firstTry: attempts === 1, hintsUsed: hinted});
      if (cqWhyLegacy()) { fin(); return; }
      cqWhyMount(body.querySelector('#fillEnd'), {item:beat, ok:true, first:attempts === 1 && !hinted}, fin);
    } finally {
      busy = false;
      if (failed && !finished) { if (++fails === 1) cqRecordMistake(beat); offerSolution(); }
      if (!finished) btn.disabled = false;
    }
  };

  /* Tras 3 comprobaciones fallidas: se puede ver la solución y seguir (cuenta como no resuelto, sin castigo). */
  function offerSolution(){
    const end = body.querySelector('#fillEnd');
    if (finished || fails < 3 || !end || end.querySelector('#fillSol')) return;
    end.innerHTML = '<div class="row act-actions" style="margin-top:10px"><button type="button" class="btn" id="fillSol">Ver solución</button></div>';
    end.querySelector('#fillSol').onclick = () => {
      let sol = parts[0];
      for (let i=0; i<nb; i++) sol += String((beat.blanks[i] && beat.blanks[i].accept && beat.blanks[i].accept[0]) || '') + parts[i+1];
      finished = true;
      inputs.forEach(x => { x.disabled = true; });
      btn.disabled = true;
      setMsg('', '<b>Solución</b><pre class="code-sol">'+esc(sol)+'</pre>');
      cqWhyMount(end, {item:beat, ok:false, answer:cqAnswerLine(beat)}, () => done({ok:false, firstTry:false, hintsUsed:hinted}));
    };
  }
});
})();
