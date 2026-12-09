/* Misiones de código (code) y web (webcode) con escalera de pistas */
(function(){
const contBtn = '<div class="row act-actions" style="margin-top:14px"><button class="btn btn-primary btn-block" id="actContinue" type="button">Continuar →</button></div>';
const MAX_FAILS = 3;
const kebab = k => String(k).replace(/[A-Z]/g, c => '-' + c.toLowerCase());
const INHERITED = ['color','font-size','font-weight','text-align','font-family'];

/* ---- Calificación web: DOM inerte (DOMParser no ejecuta scripts) + resolutor propio de CSS ---- */
function normColor(v){
  v = String(v).trim().toLowerCase();
  try {
    const c = document.createElement('canvas').getContext('2d');
    c.fillStyle = '#010203'; c.fillStyle = v;
    const a = c.fillStyle; c.fillStyle = '#040506'; c.fillStyle = v;
    if (a === c.fillStyle) return a;
  } catch (e) {}
  return v;
}
function normVal(prop, v){
  v = String(v).replace(/!important/i, '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (/color$/.test(prop)) return normColor(v);
  if (prop === 'font-weight') return v === 'normal' ? '400' : v === 'bold' ? '700' : v;
  return v;
}
function specificity(sel){
  const s = sel.replace(/\[[^\]]*\]/g, '.a').replace(/::?[\w-]+(\([^)]*\))?/g, m => /^::/.test(m) || /^:(before|after|first-line|first-letter)/.test(m) ? ' x' : '.p');
  return (s.match(/#[\w-]+/g) || []).length * 10000 + (s.match(/\.[\w-]+/g) || []).length * 100 + (s.match(/(^|[\s>+~])[a-zA-Z][\w-]*/g) || []).length;
}
function parseRules(css){
  const out = [];
  try {
    const sh = new CSSStyleSheet();
    sh.replaceSync(String(css || '').replace(/@import[^;]*;?/gi, ''));
    let n = 0;
    for (const r of sh.cssRules) {
      if (r.type !== 1) continue;
      const decl = {};
      for (let i = 0; i < r.style.length; i++) { const p = r.style[i]; decl[p] = r.style.getPropertyValue(p); }
      r.selectorText.split(',').forEach(sel => out.push({ sel: sel.trim(), spec: specificity(sel), order: n++, decl }));
    }
  } catch (e) {}
  return out;
}
function declared(el, prop, rules){
  for (let e = el; e && e.nodeType === 1; e = INHERITED.includes(prop) ? e.parentElement : null) {
    let best = null;
    for (const r of rules) {
      let m = false;
      try { m = e.matches(r.sel); } catch (_) {}
      if (m && r.decl[prop] !== undefined && (!best || r.spec > best.spec || (r.spec === best.spec && r.order > best.order))) best = r;
    }
    let v = best ? best.decl[prop] : undefined;
    const inl = e.style && e.style.getPropertyValue ? e.style.getPropertyValue(prop) : '';
    if (inl) v = inl;
    if (v !== undefined && v !== '' && v !== 'inherit') return v;
  }
  return null;
}
function gradeWeb(html, css, checks){
  const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
  const rules = parseRules(css);
  return checks.map(c => {
    let ok = false;
    try {
      const els = Array.from(doc.querySelectorAll(c.selector));
      ok = c.count != null ? els.length === c.count : els.length > 0;
      if (ok && c.text != null) ok = els.some(e => e.textContent.replace(/\s+/g, ' ').trim().toLowerCase().includes(String(c.text).trim().toLowerCase()));
      if (ok && c.style) {
        ok = els.every(e => Object.keys(c.style).every(k => {
          const p = kebab(k), v = declared(e, p, rules);
          return v != null && normVal(p, v) === normVal(p, c.style[k]);
        }));
      }
    } catch (e) { ok = false; }
    return { desc: c.desc, ok };
  });
}

window.gradeWebChecks = gradeWeb;   // expuesto para el validador de contenido

/* ---- UI común ---- */
function shell(beat, extra){
  /* Primera línea = título; el resto, párrafos cortos (lectura sin saturar). */
  const lines = String(beat.prompt || '').split('\n');
  return '<h3 class="q-stem">' + esc(lines[0]) + '</h3>' + lines.slice(1).map(l => '<p class="q-detail">' + esc(l) + '</p>').join('') + extra +
    '<div class="row act-actions code-actions">' +
      '<button type="button" class="btn btn-primary" id="codeRun">Probar</button>' +
      '<button type="button" class="btn" id="codeHint">Pista</button>' +
    '</div>' +
    '<div class="code-hints" id="codeHints" role="status" aria-live="polite"></div>' +
    '<div class="fb" id="codeMsg" role="status" aria-live="polite"></div>' +
    '<div class="code-res" id="codeRes"></div>' +
    '<div id="tutorHost" aria-live="polite"></div>' +
    '<div id="codeEnd"></div>';
}
function controller(beat, body, done, grade){
  let hints = 0, fails = 0, busy = false, finished = false;
  const $q = s => body.querySelector(s);
  const run = $q('#codeRun'), hintBtn = $q('#codeHint'), msg = $q('#codeMsg'), res = $q('#codeRes');
  const hs = beat.hints || [];
  const setMsg = (cls, html) => { msg.className = 'fb show' + (cls ? ' ' + cls : ''); msg.innerHTML = html; };
  if (!hs.length) hintBtn.disabled = true;
  hintBtn.onclick = () => {
    if (finished || hints >= hs.length) return;
    const i = hints++;
    $q('#codeHints').insertAdjacentHTML('beforeend', '<p class="code-hint"><b>Pista ' + (i + 1) + ':</b> ' + esc(hs[i]) + '</p>');
    if (hints >= hs.length) hintBtn.disabled = true;
    else hintBtn.textContent = 'Pista (' + hints + '/' + hs.length + ')';
  };
  /* Explicación del tutor: no cuenta como pista (no toca hints) */
  function tutor(ctx){
    const host = $q('#tutorHost');
    if (!host) return;
    host.innerHTML = '';
    let t = null;
    try { t = window.explainError && window.explainError(Object.assign({ lang: 'js', track: beat.track, errorNotes: beat.errorNotes }, ctx)); } catch (e) {}
    if (!t) return;
    host.innerHTML = '<div class="tutor-box" id="tutorBox" role="note" aria-live="polite"><b>Pista del tutor: ' + esc(t.title) + '</b><p>' + esc(t.why) + '</p><p><b>Prueba esto:</b> ' + esc(t.tryThis) + '</p></div>';
  }
  function finish(ok){
    finished = true;
    run.disabled = true; hintBtn.disabled = true;
    cqWhyMount($q('#codeEnd'), { item: beat, ok, first: ok && fails === 0 && hints === 0, answer: '' }, () => done({ ok, firstTry: ok && fails === 0 && hints === 0, hintsUsed: hints > 0, hints }));
  }
  function offerSolution(){
    if (finished || fails < MAX_FAILS || $q('#codeSol')) return;
    $q('#codeEnd').innerHTML = '<div class="row act-actions"><button type="button" class="btn" id="codeSol">Ver solución</button></div>';
    $q('#codeSol').onclick = () => {
      $q('#codeEnd').innerHTML = '';
      setMsg('', '<b>Solución</b>');
      res.innerHTML = '';
      res.insertAdjacentHTML('beforeend', beat.type === 'webcode'
        ? '<pre class="code-sol">' + esc(beat.solution.html) + '</pre><pre class="code-sol">' + esc(beat.solution.css) + '</pre>'
        : '<pre class="code-sol">' + esc(beat.solution) + '</pre>');
      finish(false);
    };
  }
  run.onclick = async () => {
    if (busy || finished) return;
    busy = true; run.disabled = true;
    try {
      const th = $q('#tutorHost'); if (th) th.innerHTML = '';
      const r = await grade({ setMsg, res, tutor });
      if (r === 'empty') return;
      if (r === 'ok') { setMsg('ok', '<b>✓ ¡Lo lograste!</b>'); finish(true); }
      else { if (++fails === 1) cqRecordMistake(beat); offerSolution(); }
    } finally {
      busy = false;
      if (!finished) run.disabled = false;
    }
  };
}

registerBeat('code', (beat, {body, done}) => {
  body.innerHTML = shell(beat, '<div id="codeEd"></div>');
  const ed = mountEditor(body.querySelector('#codeEd'), { lang: 'js', value: beat.starter || '', minLines: 8 });
  controller(beat, body, done, async ({setMsg, res, tutor}) => {
    const code = ed.getValue();
    if (!code.trim()) { setMsg('bad', 'Escribe algo primero'); return 'empty'; }
    setMsg('', 'Probando…');
    const r = await runJS(code, { tests: (beat.tests || []).map(t => ({ name: t.name || t.call, call: t.call, want: t.want, hidden: !!t.hidden })), timeoutMs: beat.timeoutMs || 1500 });
    res.innerHTML = '';
    if (r.timedOut) { setMsg('bad', '✗ Tiempo agotado: tu código tardó demasiado'); tutor({ code, error: 'timeout', results: [] }); return 'fail'; }
    if (!r.ok) { setMsg('bad', '✗ Tu código tiene un error: ' + esc(r.error || '')); tutor({ code, error: r.error || 'error', results: [] }); return 'fail'; }
    let html = '', bad = 0;
    r.results.forEach((x, i) => {
      const hidden = (beat.tests[i] || {}).hidden;
      if (x.pass) html += '<li class="code-ok">✓ ' + (hidden ? 'Caso oculto' : esc(x.name)) + '</li>';
      else {
        bad++;
        html += hidden ? '<li class="code-bad">✗ Falló un caso oculto</li>'
          : '<li class="code-bad">✗ ' + esc(x.name) + ': esperado <code>' + esc(JSON.stringify(x.want)) + '</code>, obtenido <code>' + esc(typeof x.got === 'string' && /^Error: /.test(x.got) ? x.got : (x.gotText !== undefined ? x.gotText : JSON.stringify(x.got))) + '</code></li>';
      }
    });
    res.innerHTML = '<ul class="code-list">' + html + '</ul>';
    if (bad) {
      setMsg('bad', '✗ ' + bad + (bad === 1 ? ' prueba falla' : ' pruebas fallan'));
      tutor({ code, error: null, results: r.results.map((x, i) => (beat.tests[i] || {}).hidden ? { name: 'oculto', pass: x.pass, hidden: true } : x) });
      return 'fail';
    }
    return 'ok';
  });
});

registerBeat('webcode', (beat, {body, done}) => {
  body.innerHTML = shell(beat,
    '<div class="code-tabs" role="tablist"><button type="button" class="btn btn-sm code-tab on" role="tab" data-t="html" aria-selected="true">HTML</button>' +
    '<button type="button" class="btn btn-sm code-tab" role="tab" data-t="css" aria-selected="false">CSS</button></div>' +
    '<div id="edHtml"></div><div id="edCss" hidden></div>' +
    '<div class="code-prev-h dim">Vista previa</div><div id="codePrev" class="code-prev"></div>');
  let prev = null, timer = null;
  const refresh = () => {
    const host = body.querySelector('#codePrev');
    if (!host) return;
    host.innerHTML = '';
    prev = runHTML(host, edH.getValue(), edC.getValue());
    prev.frame.title = 'Vista previa';
    prev.frame.style.height = '180px';
  };
  const later = () => { clearTimeout(timer); timer = setTimeout(refresh, 400); };
  const edH = mountEditor(body.querySelector('#edHtml'), { lang: 'html', value: beat.starterHTML || '', minLines: 8, onChange: later });
  const edC = mountEditor(body.querySelector('#edCss'), { lang: 'css', value: beat.starterCSS || '', minLines: 8, onChange: later });
  body.querySelector('.code-tabs').addEventListener('click', e => {
    const b = e.target.closest('.code-tab'); if (!b) return;
    body.querySelectorAll('.code-tab').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on ? 'true' : 'false'); });
    body.querySelector('#edHtml').hidden = b.dataset.t !== 'html';
    body.querySelector('#edCss').hidden = b.dataset.t !== 'css';
  });
  refresh();
  controller(beat, body, done, async ({setMsg, res}) => {
    const html = edH.getValue(), css = edC.getValue();
    if (!html.trim()) { setMsg('bad', 'Escribe algo primero'); return 'empty'; }
    refresh();
    const out = gradeWeb(html, css, beat.checks || []);
    res.innerHTML = '<ul class="code-list">' + out.map(c => '<li class="' + (c.ok ? 'code-ok' : 'code-bad') + '">' + (c.ok ? '✓ ' : '✗ ') + esc(c.desc) + '</li>').join('') + '</ul>';
    const bad = out.filter(c => !c.ok).length;
    if (bad) { setMsg('bad', '✗ Te faltan ' + bad + (bad === 1 ? ' requisito' : ' requisitos')); return 'fail'; }
    return 'ok';
  });
});
})();
