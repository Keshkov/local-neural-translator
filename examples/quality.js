import { createTranslator } from "../src/index.js";
import { readFile } from "node:fs/promises";
const translate = createTranslator({
  read: (name) => readFile(new URL("../assets/" + name, import.meta.url)),
});
for (const [to, sentences] of [
  ["ru", ["Good morning!", "The library closes at six.", "We missed the last train."]],
  ["en", ["Доброе утро!", "Где ближайшая остановка?", "Мы опоздали на поезд."]],
]) {
  for (const text of sentences) console.log(text, "→", await translate(text, { to }));
}
