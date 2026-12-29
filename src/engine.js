import { strFromU8, strToU8 } from "fflate";
export function create(model) {
  const { w, tokens, scores, offsets, ids } = model,
    source = w.Wemb ?? w.encoder_Wemb,
    destination = w.Wemb ?? w.decoder_Wemb,
    D = source.s[1],
    head = D / 8,
    half = D / 2,
    F = Float32Array;
  if (![256, 384].includes(D) || D !== destination.s[1])
    throw Error("Unsupported model");
  const vocab = new Map(tokens.map((t, i) => [t, i]));
  const byteStart = vocab.get("<0x00>"),
    firstNormal = byteStart == null ? 2 : byteStart + 256;
  function encode(text) {
    let s = "▁" + text.normalize("NFKC").trim().replace(/\s+/gu, "▁"),
      best = [0],
      prev = [],
      word = [];
    for (let i = 0; i < s.length; i++) {
      if (best[i] == null) continue;
      for (let j = i + 1; j <= s.length && j <= i + 40; j++) {
        const id = vocab.get(s.slice(i, j));
        if (id === undefined || id < firstNormal) continue;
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
        word[end] =
          byteStart == null
            ? [1]
            : Array.from(strToU8(ch), (v) => v + byteStart);
      }
    }
    let out = [0];
    for (let j = s.length; j > 0; j = prev[j]) out.unshift(...word[j]);
    return out;
  }
  function shortlist(input) {
    // Source and target token IDs are unrelated for split vocabularies.
    // Include common function words after the reserved byte tokens.
    const keep = new Set(
      Array.from(
        {
          length:
            source === destination ? Math.max(50, firstNormal + 50) : 1024,
        },
        (_, i) => i,
      ),
    );
    for (const id of input) {
      keep.add(id);
      for (let j = offsets[id * 2]; j < offsets[id * 2 + 2]; j++)
        keep.add(ids[j]);
    }
    for (let i = keep.size > 1023 ? 1024 : 50; keep.size % 8 !== 0; i++)
      keep.add(i);
    return [...keep].sort((a, b) => a - b);
  }
  // All projection dimensions in the selected architectures are multiples of eight.
  function dot(a, p, b, n) {
    let v = 0;
    for (let j = 0; j < n; j += 8, p += 8)
      v +=
        a[p] * b[j] +
        a[p + 1] * b[j + 1] +
        a[p + 2] * b[j + 2] +
        a[p + 3] * b[j + 3] +
        a[p + 4] * b[j + 4] +
        a[p + 5] * b[j + 5] +
        a[p + 6] * b[j + 6] +
        a[p + 7] * b[j + 7];
    return v;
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
      y[i] = dot(data, i * n, v, n);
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
  function embed(id, pos, m) {
    const x = new F(D);
    for (let i = 0; i < D; i++)
      x[i] =
        (id == null ? 0 : (m.data[D * id + i] * Math.sqrt(D)) / m.scale) +
        Math.sin(
          pos * Math.pow(1e-4, (i % half) / (half - 1)) +
            (i >= half ? Math.PI / 2 : 0),
        );
    return x;
  }
  function att(values, k) {
    const keys = values.map((x) => mul(x, k + "_Wk", k + "_bk")),
      v = values.map((x) => mul(x, k + "_Wv", k + "_bv"));
    return (x) => {
      const q = mul(x, k + "_Wq", k + "_bq"),
        z = new F(D);
      for (let p = 0; p < D; p += head) {
        const t = keys.map((r) => {
          let s = 0;
          for (let j = p; j < p + head; j++) s += r[j] * q[j];
          return s / Math.sqrt(head);
        });
        let total = 0,
          max = Math.max(...t);
        for (let i = 0; i < t.length; i++) total += t[i] = Math.exp(t[i] - max);
        for (let i = 0; i < t.length; i++)
          for (let j = p; j < p + head; j++) z[j] += (v[i][j] * t[i]) / total;
      }
      return norm(x, mul(z, k + "_Wo", k + "_bo"), k + "_Wo");
    };
  }
  function predict(input, candidates, cap = 40) {
    let h = input.map((id, i) => embed(id, i, source));
    for (let i = 1; i <= 6; i++) {
      const k = "encoder_l" + i;
      h = h.map(att(h, k + "_self")).map((x) => ff(x, k + "_ffn"));
    }
    const dec = Array.from({ length: w.decoder_l4_rnn_W ? 4 : 2 }, (_, j) => {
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
      let x = embed(id, pos, destination);
      for (const layer of dec) x = layer(x);
      const ws = destination;
      let best = -Infinity;
      for (const t of candidates) {
        if (t === 1) continue;
        const score =
          dot(ws.data, t * D, x, D) / ws.scale + w.decoder_ff_logit_out_b[t];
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
      .map((i) => model.target[i])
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
    translate: (s, cap, maxInputTokens = 48) => {
      const a = encode(s);
      if (a.length > maxInputTokens)
        throw Error(`Input exceeds ${maxInputTokens} tokens`);
      return decode(predict(a, shortlist(a), cap));
    },
  };
}
