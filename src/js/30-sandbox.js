/* ===== Sandbox: ejecución del código del jugador ===== */
/* Endurecimiento "best effort": un Worker no tiene DOM ni localStorage; el objetivo es
   proteger la página y dificultar falsificar la corrección. La comparación de resultados
   se hace en el hilo principal; el worker solo evalúa y devuelve valores crudos.
   Un bucle que acumule memoria (OOM) no se puede acotar desde aquí. */
function sandboxWorkerMain() {
  const pStr = JSON.stringify, pParse = JSON.parse, pPost = self.postMessage.bind(self);
  const pSlice = String.prototype.slice, pMap = Array.prototype.map, pJoin = Array.prototype.join;
  const pStrOf = String;
  const hide = ['fetch', 'XMLHttpRequest', 'WebSocket', 'importScripts', 'indexedDB', 'postMessage', 'EventSource', 'caches'];
  const lock = (t, k) => { try { Object.defineProperty(t, k, { value: undefined, writable: false, configurable: false }); } catch (e) {} };
  const MAXGOT = 10000;
  self.onmessage = (ev) => {
    const d = ev.data, nonce = d.nonce;
    self.onmessage = null;
    let proto = Object.getPrototypeOf(self);
    for (const k of hide) {
      lock(self, k);
      for (let t = proto; t && t !== Object.prototype; t = Object.getPrototypeOf(t)) { try { if (Object.getOwnPropertyDescriptor(t, k)) lock(t, k); } catch (e) {} }
    }
    try { lock(self.navigator, 'sendBeacon'); } catch (e) {}
    let nlog = 0;
    const pReplace = String.prototype.replace;
    // Réplica visible de los valores que JSON borra o convierte en null: NaN, ±Infinity, undefined
    const rep = (k, v) => {
      if (typeof v === 'number' && v !== v) return '@@CQ@@NaN';
      if (v === Infinity) return '@@CQ@@Infinity';
      if (v === -Infinity) return '@@CQ@@-Infinity';
      if (v === undefined) return '@@CQ@@undefined';
      if (typeof v === 'function' || typeof v === 'symbol') return '@@CQ@@[' + typeof v + ']';
      return v;
    };
    const ser = (a) => {
      try {
        if (typeof a === 'string') return pSlice.call(a, 0, 200);
        if (typeof a === 'function' || typeof a === 'symbol') return '[' + typeof a + ']';
        const s = pStr(a, rep);
        return pSlice.call(s === undefined ? pStrOf(a) : pReplace.call(s, /"@@CQ@@([^"]*)"/g, '$1'), 0, 200);
      } catch (e) { return '[?]'; }
    };
    const log = function () {
      if (nlog >= 50) return;
      nlog++;
      const line = pSlice.call(pJoin.call(pMap.call(arguments, ser), ' '), 0, 200);
      pPost({ nonce, t: 'log', line });
    };
    console.log = log; console.info = log; console.warn = log; console.error = log;
    const norm = (v) => {
      if (typeof v === 'function' || typeof v === 'symbol') return '[' + typeof v + ']';
      if (v === undefined) return null;
      const s = pStr(v);
      if (s === undefined) return '[no serializable]';
      if (s.length > MAXGOT) return '[truncado: ' + s.length + ' caracteres]';
      return pParse(s);
    };
    const out = { nonce, t: 'done', ok: true, error: null, results: [] };
    try {
      const thunks = [];
      const calls = [];
      for (let i = 0; i < d.calls.length; i++) {
        try { new Function('return (' + d.calls[i] + ')'); calls[calls.length] = 'function(){return (' + d.calls[i] + ')}'; }
        catch (e) { calls[calls.length] = 'null'; thunks[thunks.length] = null; continue; }
        thunks[thunks.length] = true;
      }
      const src = d.prelude + '\n' + d.code + '\n;[' + calls.join(',') + ']';
      const fns = (0, eval)(src);
      for (let i = 0; i < d.calls.length; i++) {
        if (thunks[i] === null) { out.results[out.results.length] = { err: 'llamada inválida (sintaxis)' }; continue; }
        try { const v = fns[i](); out.results[out.results.length] = { got: norm(v), txt: typeof v === 'string' ? pSlice.call(pStr(v), 0, 200) : ser(v) }; }
        catch (e) { out.results[out.results.length] = { err: pSlice.call(pStrOf((e && e.message) || e), 0, 200) }; }
      }
    } catch (e) {
      out.ok = false;
      out.error = pSlice.call(pStrOf((e && e.message) || e), 0, 300);
      out.results = [];
    }
    pPost(out);
  };
}
const SANDBOX_WORKER_SRC = '(' + sandboxWorkerMain.toString() + ')();';

function runJS(code, opts) {
  opts = opts || {};
  const tests = opts.tests || [];
  const timeoutMs = opts.timeoutMs || 1500;
  const nonce = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
  return new Promise((resolve) => {
    let url, worker, done = false, timer;
    const logs = [];
    const finish = (r) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try { worker && worker.terminate(); } catch (e) {}
      try { url && URL.revokeObjectURL(url); } catch (e) {}
      resolve(r);
    };
    const fail = (error, timedOut) => finish({ ok: false, timedOut: !!timedOut, error, logs: logs.slice(), results: [] });
    try {
      url = URL.createObjectURL(new Blob([SANDBOX_WORKER_SRC], { type: 'text/javascript' }));
      worker = new Worker(url);
    } catch (e) { return fail(String((e && e.message) || e), false); }
    worker.onmessage = (ev) => {
      const o = ev.data;
      if (done || !o || o.nonce !== nonce) return;
      if (o.t === 'log') { if (logs.length < 50) logs.push(String(o.line).slice(0, 200)); return; }
      if (o.t !== 'done') return;
      const results = [];
      if (o.ok && Array.isArray(o.results)) {
        tests.forEach((t, i) => {
          const r = o.results[i] || { err: 'sin resultado' };
          let got, pass = false;
          if (r.err !== undefined) got = 'Error: ' + String(r.err).slice(0, 200);
          else {
            try { got = JSON.parse(JSON.stringify(r.got === undefined ? null : r.got)); } catch (e) { got = null; }
            try { pass = JSON.stringify(got) === JSON.stringify(t.want); } catch (e) {}
          }
          const res = { name: String(t.name), pass, got, want: t.want, hidden: !!t.hidden };
          if (typeof r.txt === 'string') res.gotText = r.txt.slice(0, 200);
          results.push(res);
        });
      }
      finish({ ok: !!o.ok, timedOut: false, error: o.error == null ? null : String(o.error).slice(0, 300), logs: logs.slice(), results });
    };
    worker.onerror = (ev) => { if (ev.preventDefault) ev.preventDefault(); fail(String(ev.message || 'error'), false); };
    timer = setTimeout(() => fail('timeout', true), timeoutMs);
    worker.postMessage({ nonce, code: String(code), prelude: String(opts.prelude || ''), calls: tests.map((t) => String(t.call)) });
  });
}

/* runHTML: sus resultados (query) NO deben usarse para calificar: el HTML del jugador
   puede responder a los mensajes falsificando count/text/style. */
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
