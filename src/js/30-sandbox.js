/* ===== Sandbox: ejecución segura de código del jugador ===== */
const SANDBOX_WORKER_SRC = `
const __post = self.postMessage.bind(self);
const __logs = [];
const __ser = (a) => { try { return typeof a === 'string' ? a : (JSON.stringify(a) === undefined ? String(a) : JSON.stringify(a)); } catch (e) { return String(a); } };
const __log = (...a) => { if (__logs.length < 50) __logs.push(a.map(__ser).join(' ').slice(0, 200)); };
self.onmessage = (ev) => {
  const d = ev.data;
  for (const k of ['fetch', 'XMLHttpRequest', 'WebSocket', 'importScripts', 'indexedDB', 'postMessage', 'onmessage', 'EventSource', 'caches']) {
    try { Object.defineProperty(self, k, { value: undefined, configurable: true, writable: true }); } catch (e) { try { self[k] = undefined; } catch (e2) {} }
  }
  console.log = __log; console.info = __log; console.warn = __log; console.error = __log;
  const out = { ok: true, error: null, logs: __logs, results: [] };
  try {
    const calls = d.tests.map((t) => '(()=>{try{return {v:(' + t.call + ')}}catch(e){return {e:String(e&&e.message||e)}}})()');
    const src = (d.prelude || '') + '\\n' + d.code + '\\n;[' + calls.join(',') + ']';
    const res = (0, eval)(src);
    d.tests.forEach((t, i) => {
      const r = (res && res[i]) || { e: 'sin resultado' };
      const got = r.e !== undefined ? 'Error: ' + r.e : (r.v === undefined ? null : r.v);
      let pass = false;
      try { pass = r.e === undefined && JSON.stringify(r.v) === JSON.stringify(t.want); } catch (e) {}
      let g = got; try { JSON.stringify(g); } catch (e) { g = String(g); }
      out.results.push({ name: t.name, pass, got: g, want: t.want, hidden: !!t.hidden });
    });
  } catch (e) {
    out.ok = false;
    out.error = String((e && e.message) || e);
  }
  __post(out);
};
`;

function runJS(code, opts) {
  opts = opts || {};
  const tests = opts.tests || [];
  const timeoutMs = opts.timeoutMs || 2000;
  return new Promise((resolve) => {
    let url, worker, done = false, timer;
    const finish = (r) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try { worker && worker.terminate(); } catch (e) {}
      try { url && URL.revokeObjectURL(url); } catch (e) {}
      resolve(r);
    };
    const fail = (error, timedOut) => finish({ ok: false, timedOut: !!timedOut, error, logs: [], results: [] });
    try {
      url = URL.createObjectURL(new Blob([SANDBOX_WORKER_SRC], { type: 'text/javascript' }));
      worker = new Worker(url);
    } catch (e) { return fail(String((e && e.message) || e), false); }
    worker.onmessage = (ev) => {
      const o = ev.data;
      finish({ ok: !!o.ok, timedOut: false, error: o.error, logs: o.logs || [], results: o.results || [] });
    };
    worker.onerror = (ev) => { if (ev.preventDefault) ev.preventDefault(); fail(String(ev.message || 'error'), false); };
    timer = setTimeout(() => fail('timeout', true), timeoutMs);
    worker.postMessage({ code: String(code), prelude: String(opts.prelude || ''), tests: tests.map((t) => ({ name: t.name, call: t.call, want: t.want, hidden: !!t.hidden })) });
  });
}

function runHTML(host, html, css) {
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts');
  frame.style.cssText = 'width:100%;border:0;background:#fff';
  const qs = '<scr' + 'ipt>addEventListener("message",function(e){var d=e.data||{};if(d.type!=="cq-query")return;' +
    'var els=document.querySelectorAll(d.selector),el=els[0],st={};' +
    'if(el){var cs=getComputedStyle(el);["color","backgroundColor","fontSize","fontWeight","display","textAlign"].forEach(function(k){st[k]=cs[k]})}' +
    'parent.postMessage({type:"cq-result",id:d.id,count:els.length,text:el?el.textContent:"",style:st},"*")})</scr' + 'ipt>';
  frame.srcdoc = '<!doctype html><html><head><meta charset="utf-8"><style>' + (css || '') + '</style></head><body>' + (html || '') + qs + '</body></html>';
  let seq = 0;
  const loaded = new Promise((r) => frame.addEventListener('load', () => r(), { once: true }));
  function query(selector) {
    return loaded.then(() => new Promise((resolve) => {
      const id = ++seq;
      const empty = { count: 0, text: '', style: {} };
      const onMsg = (e) => {
        const d = e.data;
        if (e.source !== frame.contentWindow || !d || d.type !== 'cq-result' || d.id !== id) return;
        cleanup();
        resolve({ count: d.count, text: d.text, style: d.style || {} });
      };
      const cleanup = () => { clearTimeout(t); removeEventListener('message', onMsg); };
      const t = setTimeout(() => { cleanup(); resolve(empty); }, 2000);
      addEventListener('message', onMsg);
      try { frame.contentWindow.postMessage({ type: 'cq-query', id, selector }, '*'); } catch (e) { cleanup(); resolve(empty); }
    }));
  }
  host.appendChild(frame);
  return { frame, query };
}
