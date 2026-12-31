// SPDX-License-Identifier: MPL-2.0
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
const brands =
  /\b(?:Hugging Face|Telegram|OpenAI|GitHub|Bitcoin|Ethereum|Solana|[A-Za-z]+[A-Z][A-Z][A-Za-z]*)\b/g;
const coins =
  /\b(?:bitcoin|ethereum|solana|btc|eth|usdt|dash|moon)\b(?:[ \t,]+\b(?:bitcoin|ethereum|solana|btc|eth|usdt|dash|moon)\b)+/gi;
const technical = /\b(?:on-device )?speech-to-text(?= model\b)/gi;
function termsFor(text, from, to) {
  const terms = new Map();
  for (const [name] of text.matchAll(brands))
    if (/[a-z]/.test(name)) terms.set(name, name);
  for (const [list] of text.matchAll(coins)) {
    if (/\b(?:bitcoin|ethereum|solana|btc|eth|usdt)\b/i.test(list))
      terms.set(list, list);
  }
  if (from === "en" && to === "ru") {
    for (const [word] of text.matchAll(technical))
      terms.set(
        word,
        /^on-device/i.test(word)
          ? "для распознавания речи на устройстве"
          : "для распознавания речи",
      );
    for (const [phrase, owner, name] of text.matchAll(
      /\b([A-Za-z]+)['’]s ([A-Za-z]+)\b/g,
    )) {
      if (terms.has(owner) && terms.has(name))
        terms.set(phrase, name + " от " + owner);
    }
    if (
      [...terms.keys()].some(
        (k) =>
          /\s/.test(k) && /\b(bitcoin|ethereum|btc|solana|eth|usdt)\b/i.test(k),
      )
    ) {
      for (const [word] of text.matchAll(/\bcrypto ?currenc(?:y|ies)\b/gi))
        terms.set(word, "криптовалюты");
    }
  }
  return terms;
}
export async function mixedText(text, mode, translate, maxChars, from, to) {
  validateMixed(mode);
  if (!mode) return translate(text);
  const terms = termsFor(text, from, to);
  const names = [...terms.keys()].sort((a, b) => b.length - a.length);
  // Only letters and fixed punctuation allowed in the built-in dictionary.
  const prefix = names.length ? "\\b(?:" + names.join("|") + ")\\b|" : "";
  const protectLatin =
    mode === "preserve" && eastern.test(text.replace(literal, " "));
  const pattern = new RegExp(
    "(" +
      prefix +
      literal.source +
      (protectLatin ? "|" + latin.source : "") +
      ")",
    "giu",
  );
  const parts = text.split(pattern);
  if (parts.length === 1) return translate(text);
  const originals = parts.slice();
  const firstTerm = terms.has(parts[1]);
  for (let i = 1; i < parts.length; i += 2) {
    const original = parts[i];
    if (!terms.has(original)) continue;
    if (from === "en" && to === "ru" && /speech-to-text$/i.test(original)) {
      if (!/^ model\b/i.test(parts[i + 1])) continue;
    }
    parts[i] = terms.get(original);
  }
  const values = parts.filter((_, i) => i % 2);
  const words = parts.filter((_, i) => !(i % 2));
  if (!words.some((s) => /\p{L}/u.test(s))) return text;
  if (protectLatin && !names.length && !text.match(literal)) {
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
    .join("")
    .replace(/\[(\d+)\] model\b/g, (word, n) =>
      /speech-to-text$/i.test(originals[Number(n) * 2 - 1] ?? "") &&
      from === "en" &&
      to === "ru"
        ? "model for [" + n + "]"
        : word,
    );
  if (masked.length <= maxChars && !/\[\d+\]/.test(text)) {
    let result = await translate(masked);
    if (from === "en" && to === "ru") {
      for (let i = 0; i < values.length; i++) {
        const tag = "[" + (i + 1) + "]";
        if (
          values[i] === "Hugging Face" &&
          masked.includes("on " + tag) &&
          result.includes(" " + tag) &&
          !result.includes(" на " + tag)
        )
          result = result.replace(" " + tag, " на " + tag);
      }
      if (masked.includes("#["))
        result = result.replace(/\bNo(?=\[\d+\])/g, "№ ");
      if (result.startsWith("[1] ") && firstTerm) {
        result = result.replace(
          /^\[1\] ([А-ЯЁ])/,
          (_, c) => "[1] " + c.toLowerCase(),
        );
        if (values.includes("криптовалюты"))
          result = result.replace(
            /^\[1\] все (?:это )?(?=\[)/,
            "[1] — всё это ",
          );
      }
    }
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
  for (let i = 1; i < parts.length; i += 2) {
    if (/speech-to-text$/i.test(originals[i]) && parts[i] !== originals[i]) {
      parts[i] = "модель " + parts[i];
      parts[i + 1] = parts[i + 1].replace(/^ model\b/i, "");
    }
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

export function translationSegments(text, fineFrom = Infinity) {
  const parts = [];
  let rest = text;
  while (rest) {
    const limit = parts.length >= fineFrom ? 46 : 80;
    if (
      rest.length <= limit ||
      (/(?:0x[a-f0-9]{40}|\b[UE]Q[\w-]{46})\s/i.test(rest) &&
        rest.length <= 150) ||
      parts.length === 15
    ) {
      parts.push({ text: rest, gap: "" });
      break;
    }
    const breaks = [...rest.matchAll(/\s+|(?<=[。！？])(?=\S)/gu)].filter(
      (m) =>
        m.index > 0 &&
        !(
          /hugging$/i.test(rest.slice(0, m.index)) &&
          /^face\b/i.test(rest.slice(m.index + m[0].length))
        ) &&
        m.index + m[0].length < rest.length &&
        !(
          /\d/.test(rest[m.index - 1]) &&
          /^\d/.test(rest.slice(m.index + m[0].length))
        ),
    );
    // Оставляем место для остатка текста в пределах 16 шагов.
    const sentence = breaks.find(
      (m) => m[0].includes("\n") || /[.!?。！？]/u.test(rest[m.index - 1]),
    );
    const end = sentence?.index ?? rest.length;
    if (
      limit === 80 &&
      end > 80 &&
      end <= 112 &&
      /^[\x20-\x7e’\p{Extended_Pictographic}\s]+$/u.test(rest.slice(0, end))
    ) {
      parts.push({ text: rest.slice(0, end), gap: sentence?.[0] ?? "" });
      rest = rest.slice(end + (sentence?.[0].length ?? 0));
      continue;
    }
    const minimum = rest.length - (15 - parts.length) * 76;
    const within = breaks.filter((m) => m.index <= limit && m.index >= minimum);
    const gap =
      within.filter((m) => m[0].includes("\n")).at(-1) ??
      within.filter((m) => /[.!?。！？]/u.test(rest[m.index - 1])).at(-1) ??
      within
        .filter(
          (m) =>
            m.index >= limit / 3 && /[,;:，；：—]/u.test(rest[m.index - 1]),
        )
        .at(-1) ??
      within.at(-1) ??
      breaks.find((m) => m.index >= minimum) ??
      breaks[0];
    if (!gap) {
      parts.push({ text: rest, gap: "" });
      break;
    }
    parts.push({ text: rest.slice(0, gap.index), gap: gap[0] });
    rest = rest.slice(gap.index + gap[0].length);
  }
  return parts;
}
