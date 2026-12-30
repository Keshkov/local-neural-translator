import { prose, validateMixed } from "./mixed.js";
import { franc } from "franc";
const codes = {
  afr: "af",
  arb: "ar",
  azj: "az",
  bel: "be",
  bul: "bg",
  ben: "bn",
  bos: "bs",
  cat: "ca",
  ces: "cs",
  dan: "da",
  deu: "de",
  ell: "el",
  eng: "en",
  spa: "es",
  est: "et",
  eus: "eu",
  pes: "fa",
  fin: "fi",
  fra: "fr",
  glg: "gl",
  guj: "gu",
  heb: "he",
  hin: "hi",
  hrv: "hr",
  hun: "hu",
  ind: "id",
  isl: "is",
  ita: "it",
  jpn: "ja",
  kan: "kn",
  kor: "ko",
  lit: "lt",
  lav: "lv",
  lvs: "lv",
  mal: "ml",
  mar: "mr",
  zsm: "ms",
  mlt: "mt",
  nob: "nb",
  nld: "nl",
  nno: "nn",
  pol: "pl",
  por: "pt",
  ron: "ro",
  rus: "ru",
  slk: "sk",
  slv: "sl",
  als: "sq",
  srp: "sr",
  swe: "sv",
  tam: "ta",
  tel: "te",
  tha: "th",
  tgl: "tl",
  tur: "tr",
  uig: "ug",
  ukr: "uk",
  urd: "ur",
  vie: "vi",
  cmn: "zh-Hans",
};
export function detect(text, { mixed } = {}) {
  validateMixed(mixed);
  const t = mixed ? prose(text) : text.trim();
  if (mixed && !t) throw Error("Specify source language");
  if (/\p{Script=Latin}/u.test(t) && /\p{Script=Cyrillic}/u.test(t))
    throw Error("Specify source language");
  if (/[ぁ-ヿ]/u.test(t)) return "ja";
  if (/[가-힣]/u.test(t)) return "ko";
  if (/\p{Script=Han}/u.test(t)) return "zh-Hans";
  if (/\b(hello|good morning|how are you|thank you)\b/i.test(t)) return "en";
  if (/[іїєґ]/i.test(t)) return "uk";
  if (/[а-яё]/i.test(t) && t.length < 20) return "ru";
  if (t.length < 10 && /^[a-z\s.,!?']+$/i.test(t)) return "en";
  const result = codes[franc(t, { only: Object.keys(codes), minLength: 3 })];
  if (!result) throw Error("Specify source language");
  return result;
}
