export { translationSegments } from "./src/mixed.js";
import { createTranslator } from "./src/index.js";
export {
  createTranslator,
  telegramPreset,
  detect,
  languages,
  route,
} from "./src/index.js";

export const translate = createTranslator({
  fetch: (url) => globalThis.fetch(url),
});
