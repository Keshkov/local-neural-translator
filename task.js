import { translateStep } from "./translator.js";
export default async function ({
  text = "Good morning!",
  from = "auto",
  to = "ru",
}) {
  return translateStep({ text, from, to });
}
