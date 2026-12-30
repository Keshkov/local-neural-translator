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
