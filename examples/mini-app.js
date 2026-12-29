// Load telegram-web-app.js before calling this module.
function invoke(input) {
  return new Promise((resolve, reject) => {
    Telegram.WebApp.Serverless.call("translate", input, (err, result) =>
      err ? reject(err) : resolve(result),
    );
  });
}
export async function translateMessage(
  text,
  { from = "auto", to },
  call = invoke,
) {
  const first = await call({ text, from, to });
  if (!first.next) return first.translation;
  if (first.next.from !== "en" || first.next.to !== to || to === "en")
    throw Error("Invalid route");
  const last = await call({ text: first.translation, from: "en", to });
  if (last.next) throw Error("Unexpected extra step");
  return last.translation;
}
export async function translateExample(output) {
  const text = "Доброе утро!";
  output.textContent = text;
  try {
    output.textContent = await translateMessage(text, { to: "ja" });
  } catch {
    /* Keep the original text. */
  }
}
