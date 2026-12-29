import test from "node:test";
import assert from "node:assert/strict";
import { translateMessage } from "../examples/mini-app.js";
import { createTranslator } from "../src/index.js";
import fs from "node:fs";
test("mini app sends two bounded calls for a pivot route", async () => {
  const calls = [];
  const reply = await translateMessage(
    "Доброе утро!",
    { to: "ja" },
    async (args) => {
      calls.push(args);
      if (calls.length === 1)
        return { translation: "Good morning!", next: { from: "en", to: "ja" } };
      return { translation: "おはようございます!" };
    },
  );
  assert.equal(reply, "おはようございます!");
  assert.deepEqual(calls, [
    { text: "Доброе утро!", from: "auto", to: "ja" },
    { text: "Good morning!", from: "en", to: "ja" },
  ]);
});
test("mini app rejects unexpected route changes", async () => {
  await assert.rejects(
    translateMessage("hello", { to: "ja" }, async () => ({
      next: { from: "en", to: "de" },
    })),
    /Invalid route/,
  );
});
test("no separate fetch for an identity translation", async () => {
  const t = createTranslator();
  assert.equal(await t("こんにちは", { to: "ja" }), "こんにちは");
});
test("modular data fails closed on tampering", async () => {
  const t = createTranslator({ read: () => new Uint8Array(1) });
  await assert.rejects(t("Hello", { to: "ja" }), /checksum/);
});
test(
  "offline pivot through English",
  {
    skip:
      !fs.existsSync("assets/ruen.bin.gz") ||
      !fs.existsSync("assets/modules/en_ja_3.0-encoder.bin"),
  },
  async () => {
    const translate = createTranslator({
      read: (f) =>
        fs.readFileSync("assets/" + (f.endsWith(".bin") ? "modules/" : "") + f),
    });
    assert.equal(
      await translate("Доброе утро!", { to: "ja" }),
      "おはようございます!",
    );
  },
);
