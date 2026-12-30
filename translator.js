import { fetch } from "sdk";
import { createTranslator, route, telegramPreset } from "./src/index.js";
import { detect } from "./src/detect.js";
export { detect, route };
export const translate = createTranslator({ fetch, ...telegramPreset });
// One direct model per invocation. The caller owns the second, optional step.
export async function translateStep({ text, from = "auto", to, mixed }) {
  if (typeof text !== "string" || text.length > telegramPreset.maxChars)
    throw Error(`Expected up to ${telegramPreset.maxChars} characters`);
  if (!text.trim()) return { translation: text };
  if (from === "auto") from = detect(text, { mixed });
  const pivot = route(from, to).length === 2;
  const translation = await translate(text, {
    from,
    mixed,
    to: pivot ? "en" : to,
  });
  return pivot
    ? { translation, next: { from: "en", to, ...(mixed ? { mixed } : {}) } }
    : { translation };
}
