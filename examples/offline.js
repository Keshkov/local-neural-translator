import { createTranslator } from "../src/index.js";
import { readFile } from "node:fs/promises";
const translate = createTranslator({
  read: (name) => readFile(new URL("../assets/" + name, import.meta.url)),
});
console.log(await translate("Good morning!", { to: "ru" }));
