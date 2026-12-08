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
    '<textarea class="ed-ta" aria-label="Editor de código" aria-describedby="' + uid + '-h" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off"></textarea></div>' +
    '<div class="ed-symbols" role="group" aria-label="Símbolos"></div>' +
    '<p class="ed-hint" id="' + uid + '-h">Pulsa Esc y luego Tab para salir del editor.</p>';
  const ta = root.querySelector('textarea');
  const pre = root.querySelector('pre');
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

  let escaped = false;
  const fire = () => { render(); if (opts.onChange) opts.onChange(ta.value); };
  function render() {
    const v = ta.value;
    pre.innerHTML = edHighlight(v, lang) + '\n';
    const lines = Math.max(minLines, v.split('\n').length + 1);
    ta.style.minHeight = 'calc(' + lines + ' * 1.5em + 24px)';
  }
  function insert(txt, caretOffset) {
    const s = ta.selectionStart, e = ta.selectionEnd;
    ta.setRangeText(txt, s, e, 'end');
    if (caretOffset != null) ta.selectionStart = ta.selectionEnd = s + caretOffset;
    fire();
  }
  const lineStart = (v, i) => v.lastIndexOf('\n', i - 1) + 1;
  function outdent() {
    const v = ta.value, s = ta.selectionStart;
    const ls = lineStart(v, s);
    const m = /^ {1,2}/.exec(v.slice(ls));
    if (!m) return;
    ta.setRangeText('', ls, ls + m[0].length, 'preserve');
    const pos = Math.max(ls, s - m[0].length);
    ta.selectionStart = ta.selectionEnd = pos;
    fire();
  }
  function onKeyDown(ev) {
    if (ev.isComposing) return;
    if (ev.key === 'Escape') { escaped = true; return; }
    if (ev.key === 'Tab') {
      if (escaped || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      ev.preventDefault();
      if (ev.shiftKey) outdent(); else insert('  ');
      return;
    }
    escaped = false;
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const v = ta.value, s = ta.selectionStart, e = ta.selectionEnd;
    if (ev.key === 'Enter') {
      ev.preventDefault();
      const ls = lineStart(v, s);
      const ind = /^ */.exec(v.slice(ls, s))[0];
      const prev = v[s - 1], next = v[s];
      const opener = '{([:'.includes(prev || '#') && prev !== undefined;
      if (opener && ((prev === '{' && next === '}') || (prev === '(' && next === ')') || (prev === '[' && next === ']'))) {
        const t = '\n' + ind + '  ';
        insert(t + '\n' + ind, t.length);
      } else insert('\n' + ind + (opener ? '  ' : ''));
      return;
    }
    if (ev.key === 'Backspace' && s === e && s > 0 && ED_PAIRS[v[s - 1]] === v[s] && v[s - 1] !== undefined) {
      ev.preventDefault();
      ta.setRangeText('', s - 1, s + 1, 'end');
      fire();
      return;
    }
    if (ev.key.length !== 1) return;
    const k = ev.key;
    if (s === e && ')]}"\''.includes(k) && v[s] === k) { ev.preventDefault(); ta.selectionStart = ta.selectionEnd = s + 1; return; }
    if (ED_PAIRS[k]) {
      const quote = k === '"' || k === "'";
      if (quote && /\w/.test(v[s - 1] || '')) return;
      if (s === e && /\w/.test(v[s] || '')) return;
      ev.preventDefault();
      if (s !== e) { ta.setRangeText(k + v.slice(s, e) + ED_PAIRS[k], s, e, 'end'); ta.selectionStart = s + 1; ta.selectionEnd = e + 1; fire(); return; }
      insert(k + ED_PAIRS[k], 1);
    }
  }
  const onInput = () => fire();
  const onFocus = () => { escaped = false; if (root.scrollIntoView) root.scrollIntoView({ block: 'nearest' }); };
  const onBarDown = (ev) => { if (ev.target.closest('button')) ev.preventDefault(); };
  const onBarClick = (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    ta.focus();
    const sym = b.dataset.sym;
    if (sym === 'Tab') insert('  ');
    else if ('([{'.includes(sym)) insert(sym + ED_PAIRS[sym], 1);
    else if (')]}'.includes(sym) && ta.value[ta.selectionStart] === sym && ta.selectionStart === ta.selectionEnd) ta.selectionStart = ta.selectionEnd = ta.selectionStart + 1;
    else insert(sym);
  };
  const onScroll = () => { pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft; };
  ta.addEventListener('keydown', onKeyDown);
  ta.addEventListener('input', onInput);
  ta.addEventListener('focus', onFocus);
  ta.addEventListener('scroll', onScroll);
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
      ta.removeEventListener('keydown', onKeyDown);
      ta.removeEventListener('input', onInput);
      ta.removeEventListener('focus', onFocus);
      ta.removeEventListener('scroll', onScroll);
      bar.removeEventListener('mousedown', onBarDown);
      bar.removeEventListener('pointerdown', onBarDown);
      bar.removeEventListener('click', onBarClick);
      root.remove();
    }
  };
}
