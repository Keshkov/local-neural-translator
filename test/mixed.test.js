import test from "node:test";
import assert from "node:assert/strict";
import { detect, createTranslator } from "../index.js";
import { mixedText } from "../src/mixed.js";
import { api } from "../server.js";
import { once } from "node:events";

test("mixed detection is opt-in and separates scripts", async () => {
  assert.throws(() => detect("Hello мир"));
  for (const [text, from] of [
    ["я хочу sleeps каждый час", "ru"],
    ["you выглядишь очень странно", "ru"],
    ["明天我们在 Zoom 见。", "zh-Hans"],
    ["明日は Zoom で会いましょう。", "ja"],
    ["Zoom 에서 만나요", "ko"],
  ]) {
    for (const mixed of ["smart", "preserve"])
      assert.equal(detect(text, { mixed }), from);
  }
  await assert.rejects(
    createTranslator()("hello", { to: "en", mixed: "unknown" }),
    /Invalid mixed/,
  );
});
test("preserve restores casing while smart keeps the model's phrasing", async () => {
  const model = async () => "You look very strange";
  assert.equal(
    await mixedText("you выглядишь очень странно", "preserve", model, 256),
    "you look very strange",
  );
  assert.equal(
    await mixedText("you выглядишь очень странно", "smart", model, 256),
    "You look very strange",
  );
  assert.equal(
    await mixedText(
      "Сегодня Zoom",
      "preserve",
      async (s) => (s.includes("Zoom") ? "Meeting today" : "Today [1]"),
      256,
    ),
    "Today Zoom",
  );
});
test("both modes protect addresses, amounts, links and network names", async () => {
  const addr = "0x" + "ab12".repeat(10);
  const rest = addr + " 500 USDT BEP-20 https://example.org/a?b=1 @demo";
  for (const mode of ["smart", "preserve"]) {
    const out = await mixedText(
      "Адрес " + rest,
      mode,
      async (s) => {
        assert.ok(!s.includes(addr));
        return s.replace("Адрес", "Address");
      },
      256,
    );
    assert.equal(out, "Address " + rest);
    assert.equal(
      await mixedText(
        "Цена 500 USDT",
        mode,
        async (s) => (s.includes("[") ? "Price [2] [1]" : "Price"),
        256,
      ),
      "Price 500 USDT",
    );
    await assert.rejects(
      mixedText("Цена 500 USDT", mode, async () => "Price 1000", 256),
    );
  }
});
test("REST forwards the validated mixed mode", async (t) => {
  const server = api(async (text, options) => JSON.stringify(options));
  server.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const post = (mixed) =>
    fetch("http://127.0.0.1:" + server.address().port + "/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: "you выглядишь очень странно",
        to: "en",
        mixed,
      }),
    });
  assert.equal((await post("unknown")).status, 400);
  assert.deepEqual(
    JSON.parse((await (await post("preserve")).json()).translation),
    { from: "ru", to: "en", mixed: "preserve" },
  );
});
import { translationSegments } from "../index.js";
test("terms keep identity and ordinary words remain translatable", async () => {
  const run = (s, fn) => mixedText(s, "smart", fn, 256, "en", "ru");
  assert.equal(
    await run("Try GitHub and Hugging Face", async (s) =>
      s.replace("Try", "Попробуйте").replace("and", "и"),
    ),
    "Попробуйте GitHub и Hugging Face",
  );
  assert.equal(
    await run("Look at the moon", async (s) => {
      assert.equal(s, "Look at the moon");
      return "Луна";
    }),
    "Луна",
  );
  assert.equal(
    await run("Buy ETH dash moon", async (s) => s.replace("Buy", "Купить")),
    "Купить ETH dash moon",
  );
  assert.equal(
    await run("New speech-to-text model", async (s) =>
      s.replace("New model for", "Новая модель"),
    ),
    "Новая модель для распознавания речи",
  );
  assert.equal(
    await run("Visit https://example.com/Telegram", async (s) =>
      s.replace("Visit", "Открыть"),
    ),
    "Открыть https://example.com/Telegram",
  );
});
test("sentence boundaries, gaps and long words survive segmentation", () => {
  const sentence = "A useful example ".repeat(5) + "ends here.";
  const body = sentence + "\n\n次の例。" + "word ".repeat(22);
  const parts = translationSegments(body);
  assert.equal(parts[0].text, sentence);
  assert.equal(parts.map((p) => p.text + p.gap).join(""), body);
  assert.ok(parts.length <= 16);
});
