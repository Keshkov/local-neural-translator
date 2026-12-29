import { api } from "sdk";
import { translateStep } from "../lib/translator.js";

export default async function (message) {
  if (message.chat?.type !== "private") return;
  const text = message.text ?? "";
  if (!/^\/tr(?:\s|$)/.test(text)) return;
  const match = text.trim().match(/^\/tr\s+(\S+)\s+(\S+)\s+([\s\S]+)$/);
  let reply = "/tr en ja Good morning!";
  if (match) {
    const [, from, to, input] = match;
    try {
      const result = await translateStep({ text: input, from, to });
      reply = result.next
        ? `/tr en ${result.next.to} ${result.translation}`
        : result.translation;
    } catch {
      reply = "Check the language codes or try a shorter message.";
    }
  }
  await api.sendMessage({ chat_id: message.chat.id, text: reply });
}
