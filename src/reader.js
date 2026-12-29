import { gunzipSync, strFromU8 } from "fflate";
import { sha256 } from "@noble/hashes/sha256";
import { bytesToHex } from "@noble/hashes/utils";
import { create } from "./engine.js";
import manifest from "./manifest.js";
function weights(b) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength),
    u32 = (i) => dv.getUint32(i, true);
  const n = u32(8),
    r = [];
  let x = 16 + n * 32;
  for (let i = 0; i < n; i++) {
    let [l, t, c, d] = [0, 8, 16, 24].map((j) => u32(16 + 32 * i + j));
    r.push({ name: String.fromCharCode(...b.subarray(x, x + l - 1)), t, c, d });
    x += l;
  }
  for (let f of r) f.s = Array.from({ length: f.c }, () => u32((x += 4) - 4));
  x += 8 + u32(x);
  const w = {};
  for (const f of r) {
    let n = f.s.reduce((a, b) => a * b);
    if (f.t === 16641)
      w[f.name] = {
        data: new Int8Array(b.buffer, b.byteOffset + x, n),
        scale: dv.getFloat32(x + n, true),
        s: f.s,
      };
    else if (f.t === 1028)
      w[f.name] = new Float32Array(b.buffer, b.byteOffset + x, n);
    x += f.d;
  }
  return w;
}

function vocab(b) {
  let i = 0;
  function v() {
    let n = 0,
      s = 0;
    do {
      n |= (b[i] & 127) << s;
      s += 7;
    } while (b[i++] & 128);
    return n;
  }
  const tokens = [],
    scores = [];
  while (b[i] === 10) {
    i++;
    const l = v(),
      end = i + l;
    if (v() !== 10) throw Error();
    const len = v();
    tokens.push(strFromU8(b.subarray(i, i + len)));
    i += len;
    if (v() !== 21) throw Error();
    scores.push(
      new DataView(b.buffer, b.byteOffset + i, 4).getFloat32(0, true),
    );
    i = end;
  }
  return { tokens, scores };
}

export function inflate(gz, meta) {
  if (gz.length !== meta.bytes || bytesToHex(sha256(gz)) !== meta.sha256)
    throw Error("Model checksum mismatch");
  const b = gunzipSync(gz, { out: new Uint8Array(meta.size) });
  if (b.length !== meta.size) throw Error("Unexpected size");
  return b;
}
export function engine(pair, lex, model, vocabulary) {
  const offsets = new Uint32Array(lex.buffer, lex.byteOffset + 48, 64002);
  const ids = new Uint32Array(
    lex.buffer,
    lex.byteOffset + 48 + 8 * 32001,
    (lex.byteLength - 48 - 8 * 32001) / 4,
  );
  return create({ ...vocab(vocabulary), offsets, ids, w: weights(model) });
}
export function fromArchive(pair, bytes) {
  const meta = manifest[pair];
  const b = inflate(bytes, meta);
  return engine(
    pair,
    b.subarray(0, meta.lex),
    b.subarray(meta.lex, meta.lex + meta.model),
    b.subarray(meta.lex + meta.model),
  );
}
