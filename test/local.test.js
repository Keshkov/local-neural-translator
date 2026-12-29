import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { createLocalTranslator } from "local-neural-translator/node";
import { api } from "../server.js";

test("strict offline, corrupt cache, invalid route and failed download", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "local-translate-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  let calls = 0;
  const options = {
    directory,
    fetch: async () => {
      calls++;
      return { ok: true, body: [new Uint8Array(8)] };
    },
  };
  const local = createLocalTranslator({ ...options, offline: true });
  await assert.rejects(local.install("fr", "ja"), /offline/);
  await writeFile(join(directory, "enru.bin.gz"), "broken");
  await assert.rejects(local.translate("Hello", { to: "ru" }), /offline/);
  assert.equal(await local.translate("Hello", { to: "en" }), "Hello");
  assert.equal(calls, 0);
  const online = createLocalTranslator(options);
  await assert.rejects(online.install("../x", "en"), /Unsupported/);
  await assert.rejects(online.install("en", "ru"), /Incomplete/);
  assert.equal(calls, 1);
  assert.equal(
    await readFile(join(directory, "enru.bin.gz"), "utf8"),
    "broken",
  );
});
test("local REST API validates requests and hides internal errors", async (t) => {
  const server = api(async (text, { to }) => {
    if (to === "de") throw Error("private");
    return text;
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const url = "http://127.0.0.1:" + server.address().port;
  const post = (body, headers = {}) =>
    fetch(url + "/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
    });
  assert.equal((await fetch(url + "/health")).status, 200);
  const input = { text: "Hello!", to: "en" };
  assert.deepEqual(await (await post(input)).json(), {
    translation: "Hello!",
    from: "en",
    to: "en",
  });
  for (const data of [
    null,
    {},
    { ...input, text: "x".repeat(257) },
    { ...input, to: "xx" },
  ])
    assert.equal((await post(data)).status, 400);
  assert.equal(
    (await post(input, { Origin: "https://example.org" })).status,
    415,
  );
  assert.equal((await post({ ...input, text: "x".repeat(4097) })).status, 413);
  const bad = await post({ ...input, to: "de" });
  assert.equal(bad.status, 503);
  assert.doesNotMatch(await bad.text(), /private/);
});

test("REST accepts larger UTF-8 bodies within configured text limits", async (t) => {
  const server = api(async (text) => text, { maxChars: 1500 });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  for (const n of [1500, 1501]) {
    const res = await fetch(
      "http://127.0.0.1:" + server.address().port + "/translate",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: "猫".repeat(n),
          from: "ja",
          to: "en",
          maxChars: 2000,
        }),
      },
    );
    assert.equal(res.status, n === 1500 ? 200 : 400);
  }
});
