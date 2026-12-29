import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  mkdtempSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  translate,
  route,
  detect,
  languages,
} from "tg-serverless-cloud-translator";

test("package entry point and default transport", async (t) => {
  assert.ok(languages.includes("ja"));
  assert.equal(detect("Good morning!"), "en");
  assert.deepEqual(route("fr", "ja"), ["fr_en", "en_ja"]);
  const fetch = t.mock.method(globalThis, "fetch", async () => ({
    ok: false,
    status: 503,
  }));
  assert.equal(await translate("Hello", { to: "en" }), "Hello");
  await assert.rejects(translate("Hello", { to: "ja" }), /HTTP 503/);
  assert.equal(fetch.mock.callCount(), 1);
  assert.ok(
    fetch.mock.calls[0].arguments[0].startsWith(
      "https://github.com/Keshkov/tg-serverless-cloud-translator/releases/download/",
    ),
  );
});
test("installer does not overwrite existing handlers or write outside projects", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "translator-test-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const run = (...args) =>
    spawnSync(
      process.execPath,
      [fileURLToPath(new URL("../cli.js", import.meta.url)), "init", ...args],
      { cwd, encoding: "utf8" },
    );
  assert.match(run().stderr, /tgcloud.jsonc/);
  writeFileSync(join(cwd, "tgcloud.jsonc"), "{}");
  assert.notEqual(run("../outside").status, 0);
  mkdirSync(join(cwd, "tgcloud/handlers"), { recursive: true });
  const file = join(cwd, "tgcloud/handlers/message.js");
  writeFileSync(file, "existing");
  assert.match(run("bot").stderr, /Already exists/);
  assert.equal(readFileSync(file, "utf8"), "existing");
  assert.equal(existsSync(join(cwd, "tgcloud/lib")), false);
});
