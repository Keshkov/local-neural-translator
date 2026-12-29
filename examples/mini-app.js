// Use inside a Telegram Mini App with telegram-web-app.js loaded.
export function translateExample(output) {
  const text = "Good morning!";
  Telegram.WebApp.Serverless.call("translate", { text, to: "ru" }, (err, result) => {
    output.textContent = err ? text : result.translation;
  });
}
