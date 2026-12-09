// Editor de código móvil-friendly: <textarea> transparente sobre una capa <pre> resaltada.
// El resaltado se construye siempre con texto escapado (esc), nunca con HTML crudo del usuario.
const ED_MAX_HL = 20000;
const ED_DEFAULT_SYMBOLS = ['Tab','(',')','{','}','[',']',';','"',"'",'=','>','<',':'];
const ED_KW = {
  js: 'break case catch class const continue default do else export extends finally for function if import in instanceof let new of return switch this throw try typeof var void while with yield async await null undefined true false',
  py: 'and as assert break class continue def del elif else except finally for from global if import in is lambda None not or pass raise return try while with yield True False',
  sql: 'select from where insert into values update set delete create table drop alter join left right inner outer on group by order having limit as and or not null like in distinct count sum avg min max union primary key',
  css: '',
  html: ''
};
const ED_RE = {
  js: /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`(?:\\[\s\S]|[^`\\])*`?)|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_$][\w$]*\b)/g,
  py: /(#[^\n]*)|("""[\s\S]*?(?:"""|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_]\w*\b)/g,
  sql: /(--[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|('(?:''|[^'])*'?|"[^"\n]*"?)|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_]\w*\b)/gi,
  css: /(\/\*[\s\S]*?(?:\*\/|$))|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(#[0-9a-fA-F]{3,8}\b|-?\b\d+(?:\.\d+)?(?:px|em|rem|%|vh|vw|s|ms|deg)?\b)|(@[\w-]+|[\w-]+(?=\s*:))/g,
  html: /(<!--[\s\S]*?(?:-->|$))|("[^"\n]*"|'[^'\n]*')|(\b\d+(?:\.\d+)?\b)|(<\/?[A-Za-z][\w-]*|\/?>|\b[A-Za-z-]+(?==))/g
};
const ED_PAIRS = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'" };

function edHighlight(text, lang) {
  const re = ED_RE[lang];
  if (!re || text.length > ED_MAX_HL) return esc(text);
  const kws = new Set((ED_KW[lang] || '').split(' ').filter(Boolean));
  const ci = lang === 'sql';
  re.lastIndex = 0;
  let out = '', last = 0, m;
  while ((m = re.exec(text))) {
    if (m[0] === '') { re.lastIndex++; continue; }
    out += esc(text.slice(last, m.index));
    let cls = null;
    if (m[1] != null) cls = 'c';
    else if (m[2] != null) cls = 's';
    else if (m[3] != null) cls = 'n';
    else if (lang === 'css' || lang === 'html') cls = 'k';
    else if (kws.has(ci ? m[4].toLowerCase() : m[4])) cls = 'k';
    out += cls ? '<span class="ed-' + cls + '">' + esc(m[0]) + '</span>' : esc(m[0]);
    last = m.index + m[0].length;
  }
  return out + esc(text.slice(last));
}

function mountEditor(host, opts) {
  opts = opts || {};
  const lang = opts.lang || 'js';
  const symbols = opts.symbols || ED_DEFAULT_SYMBOLS;
  const minLines = opts.minLines || 6;
  const uid = 'ed' + Math.random().toString(36).slice(2, 8);
  const root = document.createElement('div');
  root.className = 'ed';
  root.innerHTML =
    '<div class="ed-box"><pre class="ed-hl" aria-hidden="true"></pre>' +
    '<textarea class="ed-ta" aria-label="Editor de código" aria-describedby="' + uid + '-h" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off"></textarea>' +
    '<span class="ed-meas" aria-hidden="true"></span></div>' +
    '<div class="ed-symbols" role="group" aria-label="Símbolos"></div>' +
    '<p class="ed-hint" id="' + uid + '-h">Pulsa Esc y luego Tab para salir del editor.</p>';
  const ta = root.querySelector('textarea');
  const pre = root.querySelector('pre');
  const box = root.querySelector('.ed-box');
  const meas = root.querySelector('.ed-meas');
  const bar = root.querySelector('.ed-symbols');
  symbols.forEach((s) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = s;
    b.dataset.sym = s;
    if (s === 'Tab') b.setAttribute('aria-label', 'Tabulador');
    bar.appendChild(b);
  });
  host.appendChild(root);

  let escaped = false, busy = false, vvOn = false;
  const vv = window.visualViewport;
  const LH = 21, PAD = 12;
  const fire = () => { render(); keepCaret(); if (opts.onChange) opts.onChange(ta.value); };
  function render() {
    const v = ta.value;
    pre.innerHTML = edHighlight(v, lang) + '\n';
    const lines = Math.max(minLines, v.split('\n').length + 1);
    ta.style.minHeight = 'calc(' + lines + ' * 1.5em + 24px)';
  }
  const lineStart = (v, i) => v.lastIndexOf('\n', i - 1) + 1;
  // Mantiene el cursor visible: solo .ed-box hace scroll.
  function keepCaret() {
    const v = ta.value, s = ta.selectionEnd;
    const ls = lineStart(v, s);
    meas.textContent = v.slice(ls, s);
    const x = PAD + meas.offsetWidth, y = PAD + (v.slice(0, s).split('\n').length - 1) * LH;
    meas.textContent = '';
    const cw = box.clientWidth, ch = box.clientHeight;
    if (x + 8 > box.scrollLeft + cw) box.scrollLeft = x + 8 - cw;
    else if (x - 8 < box.scrollLeft) box.scrollLeft = Math.max(0, x - 8);
    if (y + LH + 4 > box.scrollTop + ch) box.scrollTop = y + LH + 4 - ch;
    else if (y - 4 < box.scrollTop) box.scrollTop = Math.max(0, y - 4);
  }
  // Edita conservando la pila de deshacer nativa; fallback a setRangeText.
  function edit(start, end, txt, caret) {
    let ok = false;
    if (txt === '' && start === end) return;
    busy = true;
    try {
      ta.setSelectionRange(start, end);
      ok = txt === '' ? document.execCommand('delete') : document.execCommand('insertText', false, txt);
    } catch (_) { ok = false; }
    busy = false;
    if (!ok) { ta.setRangeText(txt, start, end, 'end'); }
    const c = caret == null ? start + txt.length : caret;
    ta.setSelectionRange(c, c);
    fire();
  }
  function outdent() {
    const v = ta.value, s = ta.selectionStart;
    const ls = lineStart(v, s);
    const m = /^ {1,2}/.exec(v.slice(ls));
    if (!m) return;
    edit(ls, ls + m[0].length, '', Math.max(ls, s - m[0].length));
  }
  function onKeyDown(ev) {
    if (ev.isComposing) return;
    if (ev.key === 'Shift' || ev.key === 'Control' || ev.key === 'Alt' || ev.key === 'Meta') return;
    if (ev.key === 'Escape') { escaped = true; ev.stopPropagation(); return; }
    if (ev.key === 'Tab') {
      if (escaped || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      ev.preventDefault();
      if (ev.shiftKey) outdent(); else edit(ta.selectionStart, ta.selectionEnd, '  ');
      return;
    }
    escaped = false;
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const v = ta.value, s = ta.selectionStart, e = ta.selectionEnd;
    if (ev.key === 'Backspace' && s === e && s > 0 && ED_PAIRS[v[s - 1]] === v[s]) {
      ev.preventDefault();
      edit(s - 1, s + 1, '', s - 1);
    }
  }
  // Enter y caracteres de par/cierre se manejan en beforeinput (funciona con IME móvil).
  function onBeforeInput(ev) {
    if (busy || ev.isComposing) return;
    const t = ev.inputType, v = ta.value, s = ta.selectionStart, e = ta.selectionEnd;
    if (t === 'insertLineBreak' || t === 'insertParagraph') {
      ev.preventDefault();
      const ls = lineStart(v, s);
      const ind = /^ */.exec(v.slice(ls, s))[0];
      const prev = v[s - 1], next = v[s];
      const opener = prev !== undefined && '{([:'.includes(prev);
      if ((prev === '{' && next === '}') || (prev === '(' && next === ')') || (prev === '[' && next === ']')) {
        const txt = '\n' + ind + '  ';
        edit(s, e, txt + '\n' + ind, s + txt.length);
      } else edit(s, e, '\n' + ind + (opener ? '  ' : ''));
      return;
    }
    if (t !== 'insertText' || !ev.data || ev.data.length !== 1) return;
    const k = ev.data;
    if (s === e && ')]}"\''.includes(k) && v[s] === k) { ev.preventDefault(); ta.setSelectionRange(s + 1, s + 1); keepCaret(); return; }
    if (ED_PAIRS[k]) {
      const quote = k === '"' || k === "'";
      if (quote && /\w/.test(v[s - 1] || '')) return;
      if (s === e && /\w/.test(v[s] || '')) return;
      ev.preventDefault();
      if (s !== e) { edit(s, e, k + v.slice(s, e) + ED_PAIRS[k], e + 2); ta.setSelectionRange(s + 1, e + 1); return; }
      edit(s, e, k + ED_PAIRS[k], s + 1);
    }
  }
  const onInput = () => { if (!busy) fire(); };
  const onVV = () => {
    keepCaret();
    if (bar.scrollIntoView) bar.scrollIntoView({ block: 'nearest' });
    // scrollIntoView puede dejar una fracción de píxel tapada por el teclado: se corrige con un scroll entero
    try { const over = bar.getBoundingClientRect().bottom - (vv ? vv.height : window.innerHeight); if (over > 0 && over < 4) window.scrollBy(0, Math.ceil(over)); } catch (e) {}
  };
  function vvAttach() { if (vv && !vvOn) { vv.addEventListener('resize', onVV); vv.addEventListener('scroll', onVV); vvOn = true; } }
  function vvDetach() { if (vv && vvOn) { vv.removeEventListener('resize', onVV); vv.removeEventListener('scroll', onVV); vvOn = false; } }
  const onFocus = () => { escaped = false; vvAttach(); if (root.scrollIntoView) root.scrollIntoView({ block: 'nearest' }); };
  const onBlur = () => vvDetach();
  const onBarDown = (ev) => { if (ev.target.closest('button')) ev.preventDefault(); };
  const onBarClick = (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    ta.focus();
    const sym = b.dataset.sym, s = ta.selectionStart, e = ta.selectionEnd, v = ta.value;
    if (sym === 'Tab') edit(s, e, '  ');
    else if ('([{'.includes(sym)) edit(s, e, sym + ED_PAIRS[sym], s + 1);
    else if (')]}'.includes(sym) && v[s] === sym && s === e) { ta.setSelectionRange(s + 1, s + 1); keepCaret(); }
    else edit(s, e, sym);
  };
  ta.addEventListener('keydown', onKeyDown);
  ta.addEventListener('beforeinput', onBeforeInput);
  ta.addEventListener('input', onInput);
  ta.addEventListener('focus', onFocus);
  ta.addEventListener('blur', onBlur);
  ta.addEventListener('keyup', keepCaret);
  ta.addEventListener('pointerup', keepCaret);
  bar.addEventListener('mousedown', onBarDown);
  bar.addEventListener('pointerdown', onBarDown);
  bar.addEventListener('click', onBarClick);
  ta.value = opts.value || '';
  render();

  return {
    getValue: () => ta.value,
    setValue(v) { ta.value = v == null ? '' : String(v); fire(); },
    focus() { ta.focus(); },
    destroy() {
      vvDetach();
      ta.removeEventListener('keydown', onKeyDown);
      ta.removeEventListener('beforeinput', onBeforeInput);
      ta.removeEventListener('input', onInput);
      ta.removeEventListener('focus', onFocus);
      ta.removeEventListener('blur', onBlur);
      ta.removeEventListener('keyup', keepCaret);
      ta.removeEventListener('pointerup', keepCaret);
      bar.removeEventListener('mousedown', onBarDown);
      bar.removeEventListener('pointerdown', onBarDown);
      bar.removeEventListener('click', onBarClick);
      root.remove();
    }
  };
}
