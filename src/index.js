import { mixedText, validateMixed } from "./mixed.js";
import manifest from "./manifest.js";
import routes from "./routes.js";
import { fromArchive, fromParts } from "./reader.js";
import { detect } from "./detect.js";
export { detect };
const base =
  "https://github.com/Keshkov/local-neural-translator/releases/download/";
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
export const telegramPreset = Object.freeze({
  maxChars: 256,
  maxInputTokens: 48,
  maxOutputTokens: 64,
  maxCachedModels: 1,
});

export function createTranslator({
  fetch: fetcher,
  read,
  maxChars = telegramPreset.maxChars,
  maxInputTokens = telegramPreset.maxInputTokens,
  maxOutputTokens = telegramPreset.maxOutputTokens,
  maxCachedModels = telegramPreset.maxCachedModels,
  allowAlpha = false,
} = {}) {
  for (const [name, value] of Object.entries({
    maxChars,
    maxInputTokens,
    maxOutputTokens,
    maxCachedModels,
  })) {
    if (!Number.isSafeInteger(value) || value < 1)
      throw RangeError("Invalid " + name);
  }
  const cached = new Map();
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
    const item = cached.get(pair) ?? load(pair);
    cached.delete(pair);
    cached.set(pair, item);
    if (cached.size > maxCachedModels)
      cached.delete(cached.keys().next().value);
    let model;
    try {
      model = await item;
    } catch (e) {
      if (cached.get(pair) === item) cached.delete(pair);
      throw e;
    }
    const result = model.translate(text, maxOutputTokens, maxInputTokens);
    if (!result) throw Error("Empty translation");
    return result;
  }
  return async function translate(text, { from = "auto", to, mixed } = {}) {
    validateMixed(mixed);
    if (typeof text !== "string" || text.length > maxChars)
      throw Error(`Expected up to ${maxChars} characters`);
    if (!text.trim()) return text;
    if (from === "auto") from = detect(text, { mixed });
    const steps = route(from, to, { allowAlpha });
    if (!steps.length) return text;
    return mixedText(
      text,
      mixed,
      async (input) => {
        let text = input;
        for (const pair of steps) {
          if (text.length > maxChars) throw Error("Intermediate text too long");
          text = await step(pair, text);
        }
        return text;
      },
      maxChars,
      from,
      to,
    );
  };
}
