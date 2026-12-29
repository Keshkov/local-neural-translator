import routes from "../src/routes.js";
import { createTranslator } from "../src/index.js";
import { existsSync, readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
const local = process.argv.includes("--local");
const inputs = {
  en: "Good morning!",
  af: "Goeie môre!",
  ar: "صباح الخير",
  az: "Sabahınız xeyir!",
  be: "Добрай раніцы!",
  bg: "Добро утро!",
  bn: "সুপ্রভাত",
  bs: "Dobro jutro!",
  ca: "Bon dia!",
  cs: "Dobré ráno!",
  da: "Godmorgen!",
  de: "Guten Morgen!",
  el: "Καλημέρα!",
  es: "Buenos días.",
  et: "Tere hommikust!",
  eu: "Egun on!",
  fa: "صبح بخیر",
  fi: "Hyvää huomenta!",
  gl: "Bos días!",
  gu: "સુપ્રભાત",
  he: "בוקר טוב",
  hi: "सुप्रभात",
  hr: "Dobro jutro!",
  hu: "Jó reggelt!",
  id: "Selamat pagi!",
  is: "Góðan daginn!",
  it: "Buongiorno!",
  kn: "ಶುಭೋದಯ",
  lt: "Labas rytas!",
  lv: "Labrīt!",
  ml: "സുപ്രഭാതം",
  mr: "शुभ सकाळ",
  ms: "Selamat pagi!",
  nb: "God morgen!",
  nl: "Goedemorgen!",
  pl: "Dzień dobry!",
  pt: "Bom dia!",
  ro: "Bună dimineața!",
  sk: "Dobré ráno!",
  sl: "Dobro jutro!",
  sq: "Mirëmëngjes!",
  sr: "Добро јутро!",
  sv: "God morgon!",
  ta: "காலை வணக்கம்",
  te: "శుభోదయం",
  th: "สวัสดี",
  tl: "Magandang umaga!",
  ug: "خەيرلىك ئەتىگەن",
  uk: "Доброго ранку!",
  ur: "صبح بخیر",
  vi: "Chào buổi sáng!",
  ru: "Доброе утро!",
  ja: "おはようございます。",
  ko: "안녕하세요!",
  "zh-Hans": "早上好！",
  "zh-Hant": "早上好！",
  fr: "Bonjour.",
  tr: "Günaydın!",
  mt: "Bongu!",
  nn: "God morgon!",
};
const read = (file) =>
  readFileSync("assets/" + (file.endsWith(".bin.gz") ? "" : "modules/") + file);
const tested = [],
  failed = [];
for (const [pair, meta] of Object.entries({
  ...routes,
  en_ru: { file: "enru.bin.gz" },
  ru_en: { file: "ruen.bin.gz" },
})) {
  if (local && !meta.parts && !existsSync("assets/" + meta.file)) continue;
  const [from, to] = pair.split("_");
  const translate = createTranslator({
    allowAlpha: true,
    ...(local ? { read } : { fetch }),
  });
  const text = inputs[from] ?? "2026";
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const result = await translate(text, { from, to });
      console.log(pair, JSON.stringify(result));
      tested.push(pair);
      break;
    } catch (e) {
      if (
        !local &&
        /HTTP 5|fetch failed|terminated/.test(e.message) &&
        attempt < 2
      ) {
        await delay(2000 * 2 ** attempt);
        continue;
      }
      console.error("Failed", pair, e.message);
      failed.push(pair);
      break;
    }
  }
}
console.log({ passed: tested.length, failed });
if (failed.length || !tested.length) process.exitCode = 1;
