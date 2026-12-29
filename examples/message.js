// Copy to tgcloud/handlers/message.js in a sandbox bot, after adding the library.
import { api } from "sdk";
import { translate } from "../lib/translator.js";
export default async function (message) {
  if (message.chat?.type !== "private" || !message.text?.startsWith("/ru "))
    return;
  const text = message.text.slice(4).trim();
  if (!text) return;
  let reply;
  try {
    reply = await translate(text, { from: "en", to: "ru" });
  } catch {
    reply = "Translation unavailable.";
  }
  await api.sendMessage({ chat_id: message.chat.id, text: reply });
}
