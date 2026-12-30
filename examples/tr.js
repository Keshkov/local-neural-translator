import { api } from "sdk";
import { translateStep } from "../lib/translator.js";

export default async function (message) {
  if (message.chat?.type !== "private") return;
  const text = message.text ?? "";
  const fixed = text.startsWith("/ru ");
  if (!fixed && !/^\/tr(?:\s|$)/.test(text)) return;
  const match = text.trim().match(/^\/tr\s+(\S+)\s+(\S+)\s+([\s\S]+)$/);
  const reply = { chat_id: message.chat.id, text: "/tr en ja Good morning!" };
  if (fixed || match) {
    const [, from, to, input] = fixed
      ? ["", "en", "ru", text.slice(4).trim()]
      : match;
    if (!input) return;
    try {
      const result = await translateStep({ text: input, from, to });
      reply.text = result.translation;
      if (result.next) {
        const target = result.next.to;
        const names =
          typeof Intl !== "undefined" && Intl.DisplayNames
            ? new Intl.DisplayNames(["en"], { type: "language" })
            : null;
        reply.reply_markup = {
          inline_keyboard: [
            [
              {
                text: "Translate to " + (names?.of(target) ?? target),
                callback_data: "tr:en:" + target,
              },
            ],
          ],
        };
      }
    } catch {
      reply.text = fixed
        ? "Translation unavailable."
        : "Check the language codes or try a shorter message.";
    }
  }
  await api.sendMessage(reply);
}
