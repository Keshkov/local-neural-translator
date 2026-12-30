// Split only explicit literals. Ordinary Latin text stays in context in smart mode.
const literal =
  /https?:\/\/[^\s<>"，。！？、]+|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|0x[a-f0-9]{40}\b|\b[UE]Q[\w-]{46}(?![\w-])|\b(?:TON|USDT|USDC|BTC|ETH|BNB|TRX|BEP[- ]?20|TRC[- ]?20|ERC[- ]?20)\b|@[a-z0-9_]+|[+-]?\d+(?:[.,\u00a0\u202f ]\d+)*/gi;
const latin = /[\p{Script=Latin}][\p{Script=Latin}\p{M}'’-]*/gu;
const eastern =
  /[\p{Script=Cyrillic}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Devanagari}]/u;

export function validateMixed(mode) {
  if (mode !== undefined && mode !== "smart" && mode !== "preserve")
    throw RangeError("Invalid mixed mode");
}
export function prose(text) {
  const clean = text.replace(literal, " ");
  return (eastern.test(clean) ? clean.replace(latin, " ") : clean).trim();
}

// Translate the complete sentence first. If labels are lost or reordered,
// retry bounded fragments, never returning corrupted literal values.
export async function mixedText(text, mode, translate, maxChars) {
  validateMixed(mode);
  if (!mode) return translate(text);
  const protectLatin =
    mode === "preserve" && eastern.test(text.replace(literal, " "));
  const pattern = new RegExp(
    "(" + literal.source + (protectLatin ? "|" + latin.source : "") + ")",
    "giu",
  );
  const parts = text.split(pattern);
  if (parts.length === 1) return translate(text);
  const values = parts.filter((_, i) => i % 2);
  const words = parts.filter((_, i) => !(i % 2));
  if (!words.some((s) => /\p{L}/u.test(s))) return text;
  if (protectLatin && !text.match(literal)) {
    const natural = await translate(text);
    let position = 0,
      offset = 0,
      restored = "";
    for (const match of natural.matchAll(latin)) {
      if (match[0].toLowerCase() !== values[position].toLowerCase()) continue;
      restored += natural.slice(offset, match.index) + values[position++];
      offset = match.index + match[0].length;
      if (position === values.length) return restored + natural.slice(offset);
    }
  }
  const masked = parts
    .map((part, i) => (i % 2 ? "[" + (i + 1) / 2 + "]" : part))
    .join("");
  if (masked.length <= maxChars && !/\[\d+\]/.test(text)) {
    const result = await translate(masked);
    let count = 0,
      ordered = true;
    const rest = result.replace(/\[(\d+)\]/g, (_, n) => {
      if (String(++count) !== n) ordered = false;
      return " ";
    });
    if (
      ordered &&
      count === values.length &&
      !rest.match(literal) &&
      !/\p{N}/u.test(rest) &&
      /\p{L}/u.test(rest)
    )
      return result.replace(/\[(\d+)\]/g, (_, n) => values[Number(n) - 1]);
  }
  if (words.filter((s) => /\p{L}/u.test(s)).length > 4)
    throw Error("Too many mixed fragments");
  for (let i = 0; i < parts.length; i += 2) {
    if (!/\p{L}/u.test(parts[i])) continue;
    const result = await translate(parts[i].trim());
    if (!result.trim() || result.match(literal) || /\p{N}/u.test(result))
      throw Error("Changed literal");
    parts[i] = parts[i].replace(/\S(?:[\s\S]*\S)?/, () => result.trim());
  }
  return parts.join("");
}
