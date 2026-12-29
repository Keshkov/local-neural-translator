import { strFromU8, strToU8 } from "fflate";
export function create(model) {
  const { w, tokens, scores, offsets, ids } = model,
    D = 384,
    F = Float32Array;
  const vocab = new Map(tokens.map((t, i) => [t, i]));
  function encode(text) {
    let s = "▁" + text.normalize("NFKC").trim().replace(/\s+/gu, "▁"),
      best = [0],
      prev = [],
      word = [];
    for (let i = 0; i < s.length; i++) {
      if (best[i] == null) continue;
      for (let j = i + 1; j <= s.length && j <= i + 40; j++) {
        const id = vocab.get(s.slice(i, j));
        if (id === undefined || id < 263) continue;
        const score = best[i] + scores[id];
        if (best[j] == null || score > best[j]) {
          best[j] = score;
          prev[j] = i;
          word[j] = [id];
        }
      }
      const ch = String.fromCodePoint(s.codePointAt(i)),
        end = i + ch.length;
      if (best[end] == null) {
        best[end] = best[i] - 100;
        prev[end] = i;
        word[end] = Array.from(strToU8(ch), (v) => v + vocab.get("<0x00>"));
      }
    }
    let out = [0];
    for (let j = s.length; j > 0; j = prev[j]) out.unshift(...word[j]);
    return out;
  }
  function shortlist(input) {
    const keep = new Set(Array.from({ length: 50 }, (_, i) => i));
    for (const id of input) {
      keep.add(id);
      for (let j = offsets[id * 2]; j < offsets[id * 2 + 2]; j++)
        keep.add(ids[j]);
    }
    for (let i = 50; keep.size % 8 !== 0; i++) keep.add(i);
    return [...keep].sort((a, b) => a - b);
  }
  function mul(x, k, b) {
    const {
      s: [n, m],
      scale,
      data,
    } = w[k];
    const v = x,
      y = new F(m);
    for (let i = 0; i < m; i++) {
      let z = 0;
      for (let j = 0, p = i * n; j < n; j++) z += data[p + j] * v[j];
      y[i] = z;
    }
    for (let i = 0; i < m; i++) y[i] = y[i] / scale + (b ? w[b][i] : 0);
    return y;
  }
  function norm(x, y, k) {
    const g = w[k + "_ln_scale"],
      b = w[k + "_ln_bias"];
    let avg = 0,
      ss = 0;
    for (let i = 0; i < D; i++) {
      const z = (y[i] += x[i]);
      avg += z;
      ss += z * z;
    }
    avg /= D;
    const sd = Math.sqrt(ss / D - avg * avg + 1e-6);
    for (let i = 0; i < D; i++) y[i] = ((y[i] - avg) * g[i]) / sd + b[i];
    return y;
  }
  function ff(x, k) {
    let a = mul(x, k + "_W1", k + "_b1");
    for (let i = 0; i < a.length; i++) a[i] = Math.max(0, a[i]);
    return norm(x, mul(a, k + "_W2", k + "_b2"), k + "_ffn");
  }
  function embed(id, pos) {
    const x = new F(D),
      m = w.Wemb;
    for (let i = 0; i < D; i++)
      x[i] =
        (id == null ? 0 : (m.data[D * id + i] * Math.sqrt(D)) / m.scale) +
        Math.sin(
          pos * Math.pow(1e-4, (i % 192) / 191) + (i >= 192 ? Math.PI / 2 : 0),
        );
    return x;
  }
  function att(values, k) {
    const keys = values.map((x) => mul(x, k + "_Wk", k + "_bk")),
      v = values.map((x) => mul(x, k + "_Wv", k + "_bv"));
    return (x) => {
      const q = mul(x, k + "_Wq", k + "_bq"),
        z = new F(D);
      for (let p = 0; p < D; p += 48) {
        const t = keys.map((r) => {
          let s = 0;
          for (let j = p; j < p + 48; j++) s += r[j] * q[j];
          return s / Math.sqrt(48);
        });
        let total = 0,
          max = Math.max(...t);
        for (let i = 0; i < t.length; i++) total += t[i] = Math.exp(t[i] - max);
        for (let i = 0; i < t.length; i++)
          for (let j = p; j < p + 48; j++) z[j] += (v[i][j] * t[i]) / total;
      }
      return norm(x, mul(z, k + "_Wo", k + "_bo"), k + "_Wo");
    };
  }
  function predict(input, candidates, cap = 40) {
    let h = input.map(embed);
    for (let i = 1; i <= 6; i++) {
      const k = "encoder_l" + i;
      h = h.map(att(h, k + "_self")).map((x) => ff(x, k + "_ffn"));
    }
    const dec = Array.from({ length: 4 }, (_, j) => {
      const k = "decoder_l" + (j + 1),
        f = k + "_rnn",
        context = att(h, k + "_context"),
        c = new F(D);
      return (x) => {
        const a = mul(x, f + "_W"),
          g = mul(x, f + "_Wf", f + "_bf");
        for (let i = 0; i < D; i++) {
          const r = 1 / (1 + Math.exp(-g[i]));
          c[i] = r * c[i] + (1 - r) * a[i];
          a[i] = Math.max(0, c[i]);
        }
        return ff(context(norm(x, a, f + "_ffn")), k + "_ffn");
      };
    });
    let id = null,
      out = [];
    for (let pos = 0; pos < cap; pos++) {
      let x = embed(id, pos);
      for (const layer of dec) x = layer(x);
      const ws = w.Wemb;
      let best = -Infinity;
      for (const t of candidates) {
        if (t === 1) continue;
        let score = 0;
        for (let j = 0, p = t * D; j < D; j++) score += ws.data[p + j] * x[j];
        score = score / ws.scale + w.decoder_ff_logit_out_b[t];
        if (score > best) {
          best = score;
          id = t;
        }
      }
      if (id === 0) return out;
      out.push(id);
    }
    throw Error("Output limit reached");
  }
  const decode = (out) =>
    out
      .map((i) => tokens[i])
      .join("")
      .replace(/(?:<0x[0-9A-F]{2}>)+/g, (s) =>
        strFromU8(
          Uint8Array.from(s.match(/[0-9A-F]{2}>/g), (x) => parseInt(x, 16)),
        ),
      )
      .replace(/▁/g, " ")
      .trim();
  return {
    encode,
    decode,
    shortlist,
    predict,
    translate: (s, cap) => {
      const a = encode(s);
      if (a.length > 48) throw Error("Input exceeds 48 tokens");
      return decode(predict(a, shortlist(a), cap));
    },
  };
}
