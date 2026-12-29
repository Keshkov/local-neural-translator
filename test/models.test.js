import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { createTranslator, detect } from "../src/index.js";
import manifest from "../src/manifest.js";
test("scripts and ambiguity", () => {
  assert.equal(detect("Hello!"), "en");
  assert.equal(detect("Ёж"), "ru");
  for (const s of ["42", "Hello мир"]) assert.throws(() => detect(s));
});
test("validation before network", async () => {
  const t = createTranslator();
  assert.equal(await t("hi", { to: "en" }), "hi");
  assert.equal(await t("", { to: "en" }), "");
  await assert.rejects(t("bonjour", { from: "xx", to: "ru" }), /Unsupported/);
  await assert.rejects(t("a".repeat(257), { to: "ru" }), /256/);
});
test("HTTP error clears failed load, truncated response rejected", async () => {
  let n = 0;
  const t = createTranslator({
    fetch: async (url) => {
      assert.ok(url.endsWith("/enru.bin.gz"));
      assert.ok(!url.includes("hello"));
      return n++
        ? { ok: true, body: [new Uint8Array(2)] }
        : { ok: false, status: 404 };
    },
  });
  await assert.rejects(t("hello", { to: "ru" }), /404/);
  await assert.rejects(t("hello", { to: "ru" }), /Incomplete/);
});
test("reject modified archive before decompression", async () => {
  const t = createTranslator({
    read: () => new Uint8Array(manifest.ruen.bytes),
  });
  await assert.rejects(t("Привет", { to: "en" }), /checksum/);
});
for (const [p, s, result] of [
  ["enru", "Good morning!", "Доброе утро!"],
  ["ruen", "Доброе утро!", "Good morning!"],
]) {
  const file = "assets/" + manifest[p].file;
  test("full " + p, { skip: !existsSync(file) }, async () => {
    let loads = 0;
    const t = createTranslator({
      fetch: async () => {
        loads++;
        const b = readFileSync(file);
        return { ok: true, body: [b.subarray(0, 511), b.subarray(511)] };
      },
    });
    const to = p.slice(2);
    assert.deepEqual(await Promise.all([t(s, { to }), t(s, { to })]), [
      result,
      result,
    ]);
    assert.equal(loads, 1);
  });
}

test(
  "custom input and decoder limits",
  { skip: !existsSync("assets/" + manifest.enru.file) },
  async () => {
    const run = (limits) =>
      createTranslator({
        read: (file) => readFileSync("assets/" + file),
        ...limits,
      })("Good morning!", { from: "en", to: "ru" });
    await assert.rejects(run({ maxInputTokens: 1 }), /Input exceeds 1 tokens/);
    await assert.rejects(run({ maxOutputTokens: 1 }), /Output limit reached/);
  },
);
