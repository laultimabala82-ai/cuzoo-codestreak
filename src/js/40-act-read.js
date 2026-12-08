/* Actividades de lectura: example, predict, trace */
(function(){
const KEYS = ['A','B','C','D','E','F'];
const optsHTML = (opts, disabled) => '<div class="opts">' + opts.map((o,i) =>
  '<button class="opt" data-i="'+i+'"'+(disabled?' disabled':'')+'><span class="k">'+KEYS[i]+'</span><span class="txt">'+esc(o)+'</span></button>').join('') + '</div>';
const contBtn = () => '<div class="row act-actions" style="margin-top:14px"><button class="btn btn-primary btn-block" id="actContinue">Continuar →</button></div>';

registerBeat('example', (beat, {body, done}) => {
  const notes = {};
  (beat.notes||[]).forEach(n => { notes[n.line] = n.text; });
  const noteIdx = Object.keys(notes).map(Number);
  const shown = new Set();
  // desvanecido: los k primeros pasos con nota se piden como "intenta explicar" antes de revelarse
  const faded = new Set(noteIdx.slice().sort((a, b) => a - b).slice(0, Math.min(noteIdx.length, typeof fadeForBeat==='function' ? fadeForBeat(beat) : 0)));
  let selfExplained = 0;
  body.innerHTML =
    (beat.title ? '<h3 class="q-stem">'+esc(beat.title)+'</h3>' : '') +
    '<p class="ex-prog dim">Toca cada línea con nota para leer qué hace.</p>' +
    '<div class="ex-code">' + beat.lines.map((l,i) =>
      '<button type="button" class="ex-line'+(faded.has(i)?' ex-faded':'')+'" data-i="'+i+'"><span class="ex-src">'+esc(l)+'</span>'+(faded.has(i)?'<span class="ex-note ex-ask">🤔 Completa tú: ¿qué hace esta línea?</span>':'')+'</button>'+
        (faded.has(i)?'<button type="button" class="btn btn-sm ex-try" data-i="'+i+'">Intentar explicar</button>':'')).join('') + '</div>' +
    '<h3 class="q-stem">'+esc(beat.check.q)+'</h3>' + optsHTML(beat.check.opts, true) +
    '<div class="fb" id="actFb"></div><div id="actEnd"></div>';
  const prog = body.querySelector('.ex-prog');
  const opts = Array.from(body.querySelectorAll('.opt'));
  const updateProg = () => {
    const left = noteIdx.length - shown.size;
    prog.textContent = left > 0 ? 'Notas por revelar: ' + left : 'Todas las notas reveladas. Responde la pregunta.';
    if (left <= 0 && !answered) opts.forEach(o => { o.disabled = false; });
  };
  let answered = false;
  const reveal = (i, b) => {
    shown.add(i); b.classList.add('shown');
    const ask = b.querySelector('.ex-ask'); if(ask) ask.remove();
    const s = document.createElement('span'); s.className = 'ex-note'; s.textContent = '💬 ' + notes[i];
    b.appendChild(s);
    updateProg();
  };
  body.querySelectorAll('.ex-line').forEach(b => {
    b.onclick = () => {
      const i = +b.dataset.i;
      if(!(i in notes) || shown.has(i) || faded.has(i)) return;
      reveal(i, b);
    };
  });
  body.querySelectorAll('.ex-try').forEach(t => {
    t.onclick = () => {
      const i = +t.dataset.i;
      const b = body.querySelector('.ex-line[data-i="'+i+'"]');
      if(!b || shown.has(i)) return;
      selfExplained++; t.remove(); reveal(i, b);
    };
  });
  updateProg();
  body.querySelector('.opts').addEventListener('click', e => {
    const b = e.target.closest('.opt');
    if (!b || b.disabled || answered) return;
    answered = true;
    opts.forEach(o => { o.disabled = true; });
    const ok = +b.dataset.i === beat.check.correct;
    if (ok) { b.classList.add('good'); done({ok:true, firstTry:true, selfExplained}); return; }
    b.classList.add('bad'); opts[beat.check.correct].classList.add('good');
    const fb = body.querySelector('#actFb');
    fb.className = 'fb show bad';
    fb.innerHTML = '<b>✗ No es esa.</b> La correcta está marcada en verde.';
    const end = body.querySelector('#actEnd'); end.innerHTML = contBtn();
    end.querySelector('#actContinue').onclick = () => done({ok:false, firstTry:false});
  });
});

registerBeat('predict', (beat, {body, done}) => {
  body.innerHTML =
    '<h3 class="q-stem">¿Qué muestra?</h3><div class="q-code">'+esc(beat.code)+'</div>' +
    optsHTML(beat.opts) + '<div class="fb" id="actFb"></div><div id="actEnd"></div>';
  let answered = false;
  body.querySelector('.opts').addEventListener('click', async e => {
    const b = e.target.closest('.opt');
    if (!b || answered) return;
    answered = true;
    const opts = Array.from(body.querySelectorAll('.opt'));
    opts.forEach(o => { o.disabled = true; });
    const ok = +b.dataset.i === beat.correct;
    b.classList.add(ok ? 'good' : 'bad');
    if (!ok && opts[beat.correct]) opts[beat.correct].classList.add('good');
    let real;
    try {
      const r = await runJS(beat.code);
      real = r.ok ? (r.logs.join('\n') || '(sin salida)') : 'Error: ' + (r.error || 'desconocido');
    } catch (err) { real = 'Error: ' + String((err && err.message) || err); }
    const fb = body.querySelector('#actFb');
    fb.className = 'fb show ' + (ok ? 'ok' : 'bad');
    fb.innerHTML = (ok ? '<b>✓ ¡Correcto!</b>' : '<b>✗ No es esa.</b> La correcta está marcada en verde.') +
      (beat.why ? '<div class="why">'+esc(beat.why)+'</div>' : '');
    const end = body.querySelector('#actEnd');
    end.innerHTML = '<div class="act-real"><b>Salida real:</b><pre>'+esc(real)+'</pre></div>' + contBtn();
    end.querySelector('#actContinue').onclick = () => done(ok ? {ok:true, firstTry:true} : {ok:false, firstTry:false});
  });
});

registerBeat('trace', (beat, {body, done}) => {
  const vars = beat.vars, steps = beat.steps;
  let cur = -1, mistakes = 0, pending = 0;
  const known = {};      // valores ya confirmados por variable
  body.innerHTML =
    '<h3 class="q-stem">Sigue el código paso a paso</h3>' +
    '<div class="tr-code">' + beat.lines.map((l,i) =>
      '<div class="tr-line" data-i="'+i+'"><span class="n">'+(i+1)+'</span><span>'+esc(l)+'</span></div>').join('') + '</div>' +
    '<table class="tr-table"><thead><tr>' + vars.map(v => '<th>'+esc(v)+'</th>').join('') + '</tr></thead><tbody><tr id="trRow"></tr></tbody></table>' +
    '<div class="fb" id="actFb"></div>' +
    '<div class="row act-actions" style="margin-top:14px"><button class="btn btn-primary btn-block" id="trNext">Siguiente paso →</button></div>';
  const row = body.querySelector('#trRow'), next = body.querySelector('#trNext'), fb = body.querySelector('#actFb');
  const lineEls = body.querySelectorAll('.tr-line');
  let finished = false;
  const paintRow = () => {
    row.innerHTML = vars.map(v => '<td data-v="'+esc(v)+'">'+(known[v] !== undefined && known[v] !== '' ? esc(known[v]) : '—')+'</td>').join('');
  };
  paintRow();
  const refresh = () => {
    next.disabled = pending > 0;
    next.textContent = cur >= steps.length - 1 && cur >= 0 ? 'Terminar ✓' : 'Siguiente paso →';
  };
  const showStep = () => {
    const st = steps[cur];
    const line = typeof st.__line === 'number' ? st.__line : cur;
    lineEls.forEach((el, i) => el.classList.toggle('cur', i === line));
    pending = 0; fb.className = 'fb'; fb.textContent = '';
    row.innerHTML = '';
    vars.forEach(v => {
      const td = document.createElement('td'); td.dataset.v = v; row.appendChild(td);
      const val = st[v] === undefined ? '' : String(st[v]);
      const changed = val !== '' && val !== (known[v] === undefined ? '' : known[v]);
      if (!changed) { td.textContent = known[v] ? known[v] : '—'; return; }
      const inp = document.createElement('input');
      inp.type = 'text'; inp.className = 'tr-in'; inp.setAttribute('aria-label', 'Valor de ' + v);
      inp.autocomplete = 'off'; inp.autocapitalize = 'off'; inp.spellcheck = false;
      td.appendChild(inp); pending++;
      let last = null;
      const check = () => {
        if (inp.readOnly) return;
        const t = inp.value.trim();
        if (t === '' || t === last) return;
        last = t;
        if (t === val) {
          inp.classList.remove('bad'); inp.classList.add('good'); inp.readOnly = true;
          known[v] = val; pending--; refresh();
        } else {
          mistakes++; inp.classList.add('bad');
          fb.className = 'fb show bad'; fb.textContent = '✗ El valor de ' + v + ' no es ese. Corrígelo para seguir.';
        }
      };
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); check(); } });
      inp.addEventListener('change', check);
      inp.addEventListener('input', () => { inp.classList.remove('bad'); last = null; });
    });
    refresh();
    const first = row.querySelector('input'); if (first) first.focus();
  };
  next.onclick = () => {
    if (finished || pending > 0) return;
    if (cur >= steps.length - 1 && cur >= 0) {
      finished = true; next.disabled = true;
      done({ok: mistakes === 0, firstTry: mistakes === 0});
      return;
    }
    cur++; showStep();
  };
});
})();
