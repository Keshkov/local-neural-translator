// tgcloud/handlers/callback_query.js
import { api } from "sdk";
import { route, translateStep } from "../lib/translator.js";

function isDirectTarget(to) {
  try {
    return route("en", to).length === 1;
  } catch {
    return false;
  }
}

export default async function (query) {
  const { id, data, message, from } = query;
  if (
    typeof id !== "string" ||
    !id ||
    typeof data !== "string" ||
    !data.startsWith("tr:")
  )
    return;
  const chat = message?.chat;
  const target = data.match(/^tr:en:([a-zA-Z-]+)$/)?.[1];
  // Bind untrusted callback data to a button on the original private message.
  if (
    !target ||
    data !== "tr:en:" + target ||
    !isDirectTarget(target) ||
    chat?.type !== "private" ||
    !Number.isSafeInteger(chat.id) ||
    chat.id !== from?.id ||
    message.date === 0 ||
    message.from?.is_bot !== true ||
    typeof message.text !== "string" ||
    !message.text.trim() ||
    !message.reply_markup?.inline_keyboard?.some((row) =>
      row.some((button) => button.callback_data === data),
    )
  ) {
    await api.answerCallbackQuery({
      callback_query_id: id,
      text: "This translation button is unavailable.",
    });
    return;
  }
  await api.answerCallbackQuery({ callback_query_id: id });
  let text;
  try {
    const result = await translateStep({
      text: message.text,
      from: "en",
      to: target,
    });
    text = result.translation;
  } catch {
    text = "Translation unavailable. Try a shorter message.";
  }
  await api.sendMessage({ chat_id: chat.id, text });
}
