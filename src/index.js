import manifest from "./manifest.js";
import { fromArchive } from "./reader.js";
const base =
  "https://github.com/Keshkov/tg-serverless-cloud-translator/releases/download/models-v2.1/";
export function detect(text) {
  const ru = /[а-яё]/i.test(text),
    en = /[a-z]/i.test(text);
  if (ru === en) throw Error("Specify source language");
  return ru ? "ru" : "en";
}
async function download(fetcher, meta) {
  const r = await fetcher(base + meta.file);
  if (!r.ok) throw Error("Model HTTP " + r.status);
  const gz = new Uint8Array(meta.bytes);
  let j = 0;
  for await (const chunk of r.body) {
    if (!ArrayBuffer.isView(chunk) && !(chunk instanceof ArrayBuffer))
      throw Error(
        "Stream type " +
          typeof chunk +
          " " +
          Object.prototype.toString.call(chunk),
      );
    const bytes = ArrayBuffer.isView(chunk)
      ? new Uint8Array(chunk.buffer, chunk.byteOffset, chunk.byteLength)
      : new Uint8Array(chunk);
    if (j + bytes.length > gz.length) throw Error("Oversized model");
    gz.set(bytes, j);
    j += bytes.length;
  }
  if (j !== gz.length) throw Error("Incomplete model " + j);
  return gz;
}
export function createTranslator({ fetch: fetcher, read } = {}) {
  let cached;
  async function load(pair) {
    const meta = manifest[pair];
    if (read) return fromArchive(pair, await read(meta.file));
    if (!fetcher) throw Error("Provide fetch or read");
    return fromArchive(pair, await download(fetcher, meta));
  }
  return async function translate(text, { from = "auto", to } = {}) {
    if (typeof text !== "string" || text.length > 256)
      throw Error("Expected up to 256 characters");
    if (!text.trim()) return text;
    if (from === "auto") from = detect(text);
    if (!["en", "ru"].includes(from) || !["en", "ru"].includes(to))
      throw Error("Unsupported language");
    if (from === to) return text;
    const pair = from + to;
    if (cached?.pair !== pair) cached = { pair, promise: load(pair) };
    const item = cached;
    let model;
    try {
      model = await item.promise;
    } catch (e) {
      if (item === cached) cached = null;
      throw e;
    }
    return model.translate(text, 64);
  };
}
