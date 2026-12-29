import test from "node:test";
import assert from "node:assert/strict";
import { createTranslator, telegramPreset } from "local-neural-translator";
import { createLocalTranslator } from "local-neural-translator/node";

test("Telegram defaults and per-instance UTF-16 limits", async () => {
  assert.deepEqual(telegramPreset, {
    maxChars: 256,
    maxInputTokens: 48,
    maxOutputTokens: 64,
    maxCachedModels: 1,
  });
  assert.ok(Object.isFrozen(telegramPreset));
  const options = { from: "en", to: "en" };
  const text = "😀".repeat(129);
  await assert.rejects(createTranslator()(text, options), /256/);
  const local = createLocalTranslator({ maxChars: 258, offline: true });
  assert.equal(await local.translate(text, options), text);
  await assert.rejects(local.translate(text + "!", options), /258/);
  for (const key of Object.keys(telegramPreset))
    for (const value of [0, -1, 1.5, Infinity, "2", null])
      assert.throws(() => createLocalTranslator({ [key]: value }), RangeError);
});

test("concurrent translations share cached loads and evict the least recently used model", async () => {
  const files = [];
  const translate = createTranslator({
    maxCachedModels: 2,
    async read(file) {
      files.push(file);
      throw Error("test load");
    },
  });
  const requests = ["ru", "fr", "ru", "de", "ru", "fr"].map((to) =>
    translate("Hi", { from: "en", to }),
  );
  await Promise.all(
    requests.map((request) => assert.rejects(request, /test load/)),
  );
  assert.equal(files.length, 4);
  assert.equal(files[1], files[3]);
});
