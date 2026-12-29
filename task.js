import { translate } from "./translator.js";
export default async function ({
  text = "Good morning!",
  from = "auto",
  to = "ru",
}) {
  return { translation: await translate(text, { from, to }) };
}
