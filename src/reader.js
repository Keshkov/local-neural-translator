import { gunzipSync, strFromU8 } from "fflate";
import { sha256 } from "@noble/hashes/sha256";
import { bytesToHex } from "@noble/hashes/utils";
import { create } from "./engine.js";
import manifest from "./manifest.js";
export function tensorTable(b) {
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
  for (const f of r) {
    f.offset = x;
    x += f.d;
  }
  if (x !== b.byteLength) throw Error("Invalid tensor table");
  return r;
}
function weights(b) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength),
    r = tensorTable(b);
  const w = {};
  for (const f of r) {
    const x = f.offset;
    let n = f.s.reduce((a, b) => a * b);
    if (f.t === 16641)
      w[f.name] = {
        data: new Int8Array(b.buffer, b.byteOffset + x, n),
        scale: dv.getFloat32(x + n, true),
        s: f.s,
      };
    else if (f.t === 1028)
      w[f.name] = new Float32Array(b.buffer, b.byteOffset + x, n);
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

export function inflate(gz, meta, out = new Uint8Array(meta.size)) {
  if (gz.length !== meta.bytes || bytesToHex(sha256(gz)) !== meta.sha256)
    throw Error("Model checksum mismatch");
  const b = gunzipSync(gz, { out });
  if (b.length !== meta.size) throw Error("Unexpected size");
  return b;
}
export function engine(meta, lex, model, vocabulary) {
  const n = new DataView(lex.buffer, lex.byteOffset).getUint32(32, true);
  const offsets = new Uint32Array(lex.buffer, lex.byteOffset + 48, 2 * n);
  const ids = new Uint32Array(
    lex.buffer,
    lex.byteOffset + 48 + 8 * n,
    (lex.byteLength - 48 - 8 * n) / 4,
  );
  const source = vocab(vocabulary.subarray(0, meta.src ?? vocabulary.length));
  const target =
    meta.src && vocabulary.length > meta.src
      ? vocab(vocabulary.subarray(meta.src))
      : source;
  const w = weights(model);
  if (
    n !== source.tokens.length + 1 ||
    target.tokens.length !== w.decoder_ff_logit_out_b.length
  )
    throw Error("Vocabulary mismatch");
  return create({ ...source, target: target.tokens, offsets, ids, w });
}
export function fromArchive(pair, bytes, meta = manifest[pair]) {
  const b = inflate(bytes, meta);
  return engine(
    meta,
    b.subarray(0, meta.lex),
    b.subarray(meta.lex, meta.lex + meta.model),
    b.subarray(meta.lex + meta.model),
  );
}
export async function fromParts(meta, read) {
  const [dict, first, last] = meta.parts;
  const d = inflate(await read(dict), dict);
  const model = new Uint8Array(meta.model);
  inflate(await read(first), first, model.subarray(0, first.size));
  inflate(await read(last), last, model.subarray(first.size));
  return engine(meta, d.subarray(0, meta.lex), model, d.subarray(meta.lex));
}
