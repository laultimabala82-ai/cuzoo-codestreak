// Apex engine: seeded RNG + small MLP with Adam. No DOM, no game knowledge.
(function () {
  const A = (globalThis.Apex = globalThis.Apex || {});

  A.rng = function (seed) {
    let s = seed >>> 0;
    const f = () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.gauss = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * f()); };
    f.int = (n) => Math.floor(f() * n);
    return f;
  };

  class MLP {
    // sizes e.g. [18, 24, 16, 2]; tanh everywhere (outputs live in [-1, 1]).
    constructor(sizes, rng) {
      this.sizes = sizes;
      this.off = [];
      let n = 0;
      for (let l = 0; l < sizes.length - 1; l++) { this.off.push(n); n += sizes[l + 1] * sizes[l] + sizes[l + 1]; }
      this.p = new Float64Array(n);
      this.g = new Float64Array(n);
      this.m = new Float64Array(n);
      this.v = new Float64Array(n);
      this.t = 0;
      this.a = sizes.map((s) => new Float64Array(s));
      this.d = sizes.map((s) => new Float64Array(s));
      if (rng) {
        for (let l = 0; l < sizes.length - 1; l++) {
          const o = this.off[l], nin = sizes[l], nout = sizes[l + 1], sc = Math.sqrt(1 / nin);
          for (let k = 0; k < nin * nout; k++) this.p[o + k] = rng.gauss() * sc;
        }
      }
    }
    forward(x) {
      const a = this.a, S = this.sizes, p = this.p;
      a[0].set(x);
      for (let l = 0; l < S.length - 1; l++) {
        const o = this.off[l], nin = S[l], nout = S[l + 1], bo = o + nin * nout, src = a[l], dst = a[l + 1];
        for (let j = 0; j < nout; j++) {
          let s = p[bo + j];
          const r = o + j * nin;
          for (let i = 0; i < nin; i++) s += p[r + i] * src[i];
          dst[j] = Math.tanh(s);
        }
      }
      return a[S.length - 1];
    }
    // batch: [{x, y, w}] weighted MSE, one Adam step. Returns mean loss.
    train(batch, lr = 0.003) {
      if (!batch.length) return 0;
      const S = this.sizes, L = S.length - 1, p = this.p, g = this.g, a = this.a, d = this.d;
      g.fill(0);
      let loss = 0, wsum = 0;
      for (const b of batch) {
        const out = this.forward(b.x), w = b.w;
        wsum += w;
        for (let j = 0; j < S[L]; j++) {
          const e = out[j] - b.y[j];
          loss += w * e * e;
          d[L][j] = e * w * (1 - out[j] * out[j]);
        }
        for (let l = L - 1; l >= 0; l--) {
          const o = this.off[l], nin = S[l], nout = S[l + 1], bo = o + nin * nout;
          if (l > 0) d[l].fill(0);
          for (let j = 0; j < nout; j++) {
            const dj = d[l + 1][j];
            g[bo + j] += dj;
            const r = o + j * nin;
            for (let i = 0; i < nin; i++) {
              g[r + i] += dj * a[l][i];
              if (l > 0) d[l][i] += p[r + i] * dj;
            }
          }
          if (l > 0) for (let i = 0; i < nin; i++) d[l][i] *= 1 - a[l][i] * a[l][i];
        }
      }
      const inv = 1 / Math.max(wsum, 1e-6);
      let gn = 0;
      for (let k = 0; k < g.length; k++) { g[k] *= inv; gn += g[k] * g[k]; }
      gn = Math.sqrt(gn);
      const clip = gn > 1 ? 1 / gn : 1; // gradient-norm clip keeps rare huge lessons from wrecking the net
      this.t++;
      const b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, this.t), c2 = 1 - Math.pow(b2, this.t);
      for (let k = 0; k < p.length; k++) {
        const gk = g[k] * clip;
        this.m[k] = b1 * this.m[k] + (1 - b1) * gk;
        this.v[k] = b2 * this.v[k] + (1 - b2) * gk * gk;
        p[k] -= (lr * (this.m[k] / c1)) / (Math.sqrt(this.v[k] / c2) + 1e-8);
      }
      return loss * inv;
    }
    resetOpt() { this.m.fill(0); this.v.fill(0); this.t = 0; }
    clone() { const n = new MLP(this.sizes); n.p.set(this.p); return n; }
    mutate(sigma, rate, rng) {
      for (let k = 0; k < this.p.length; k++) if (rng() < rate) this.p[k] += rng.gauss() * sigma;
    }
    // Neuron-wise crossover: whole rows (a neuron's incoming weights + bias) come from one parent.
    static crossover(A_, B_, rng) {
      const c = A_.clone(), S = A_.sizes;
      for (let l = 0; l < S.length - 1; l++) {
        const o = A_.off[l], nin = S[l], nout = S[l + 1], bo = o + nin * nout;
        for (let j = 0; j < nout; j++) {
          if (rng() < 0.5) continue;
          for (let i = 0; i < nin; i++) c.p[o + j * nin + i] = B_.p[o + j * nin + i];
          c.p[bo + j] = B_.p[bo + j];
        }
      }
      return c;
    }
    toJSON() { return { sizes: this.sizes, p: Array.from(this.p) }; }
    static fromJSON(j) { const n = new MLP(j.sizes); n.p.set(j.p); return n; }
  }
  A.MLP = MLP;
})();
