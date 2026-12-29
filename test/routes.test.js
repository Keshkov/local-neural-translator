import test from "node:test";
import assert from "node:assert/strict";
import { route, languages, createTranslator } from "../src/index.js";
import routes from "../src/routes.js";
import fs from "node:fs";
import { fromArchive, fromParts } from "../src/reader.js";
test("validates both translation legs before download", async () => {
  assert.equal(languages.length, 60);
  assert.deepEqual(route("ru", "ja"), ["ru_en", "en_ja"]);
  assert.deepEqual(route("en", "zh-Hans"), ["en_zh-Hans"]);
  assert.throws(() => route("mt", "en"));
  assert.deepEqual(route("mt", "en", { allowAlpha: true }), ["mt_en"]);
  let calls = 0;
  const t = createTranslator({
    fetch: () => {
      calls++;
    },
  });
  await assert.rejects(
    t("bonjour", { from: "fr", to: "nn" }),
    /Unsupported direction/,
  );
  assert.equal(calls, 0);
});
test("all selected assets fit the per-response budget", () => {
  let large = 0;
  for (const m of Object.values(routes)) {
    if (m.parts) {
      large++;
      assert.equal(m.parts.length, 3);
      assert.equal(
        m.parts.reduce((n, p) => n + p.size, 0),
        m.size,
      );
    }
    for (const p of m.parts ?? [m])
      assert.ok(p.bytes > 0 && p.bytes <= 30000000);
  }
  assert.equal(large, 8);
});
const phrases = {
  ja: "おはようございます。",
  ko: "안녕하세요!",
  "zh-Hans": "早上好！",
  "zh-Hant": "早上好！",
  en: "Good morning!",
};
for (const [k, m] of Object.entries(routes)) {
  if (!m.parts) continue;
  const local =
    fs.existsSync("assets/" + m.file) &&
    m.parts.every((p) => fs.existsSync("assets/modules/" + p.file));
  test("modular and original " + k, { skip: !local }, async () => {
    const s = phrases[m.id.split("_")[0]];
    const a = fromArchive(k, fs.readFileSync("assets/" + m.file), m).translate(
      s,
      64,
    );
    const b = (
      await fromParts(m, (p) => fs.readFileSync("assets/modules/" + p.file))
    ).translate(s, 64);
    assert.equal(a, b);
    assert.ok(a.length);
    if (k === "en_ja") assert.match(a, /おはよう/);
  });
}
