import manifest from "./manifest.js";
import routes from "./routes.js";
import { fromArchive, fromParts } from "./reader.js";
import { detect } from "./detect.js";
export { detect };
const base =
  "https://github.com/Keshkov/tg-serverless-cloud-translator/releases/download/";
export async function download(fetcher, meta, tag, output) {
  const r = await fetcher(base + tag + "/" + meta.file);
  if (!r.ok) throw Error("Model HTTP " + r.status);
  const gz = output ?? new Uint8Array(meta.bytes);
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

export const pairs = { ...routes, en_ru: manifest.enru, ru_en: manifest.ruen };
export const languages = Object.freeze(
  [...new Set(Object.keys(pairs).flatMap((k) => k.split("_")))].sort(),
);
export function route(from, to, { allowAlpha = false } = {}) {
  if (!languages.includes(from) || !languages.includes(to))
    throw Error("Unsupported language");
  if (from === to) return [];
  const steps =
    from === "en" || to === "en"
      ? [from + "_" + to]
      : [from + "_en", "en_" + to];
  for (const step of steps) {
    const m = pairs[step];
    if (!m || (m.alpha && !allowAlpha))
      throw Error("Unsupported direction " + step);
  }
  return steps;
}
export function releaseTag(meta) {
  return meta.parts
    ? "firefox-modules-001"
    : meta.id
      ? "firefox-models-001"
      : "models-v2.1";
}
export function createTranslator({
  fetch: fetcher,
  read,
  allowAlpha = false,
} = {}) {
  let cached;
  async function load(pair) {
    const meta = pairs[pair];
    const tag = releaseTag(meta);
    const get = (m, output) =>
      read ? read(m.file) : download(fetcher, m, tag, output);
    if (!read && !fetcher) throw Error("Provide fetch or read");
    if (meta.parts) return fromParts(meta, get);
    return fromArchive(pair, await get(meta), meta);
  }
  async function step(pair, text) {
    if (cached?.pair !== pair) cached = { pair, promise: load(pair) };
    const item = cached;
    let model;
    try {
      model = await item.promise;
    } catch (e) {
      if (item === cached) cached = null;
      throw e;
    }
    const result = model.translate(text, 64);
    if (!result) throw Error("Empty translation");
    return result;
  }
  return async function translate(text, { from = "auto", to } = {}) {
    if (typeof text !== "string" || text.length > 256)
      throw Error("Expected up to 256 characters");
    if (!text.trim()) return text;
    if (from === "auto") from = detect(text);
    for (const pair of route(from, to, { allowAlpha })) {
      if (text.length > 256) throw Error("Intermediate text too long");
      text = await step(pair, text);
    }
    return text;
  };
}
