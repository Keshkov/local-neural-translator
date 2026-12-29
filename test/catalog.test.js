import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
const catalog = JSON.parse(readFileSync("catalog.json"));
test("catalog 001 covers complete pinned model groups", () => {
  const pairs = new Set(),
    distinct = new Set();
  for (const [id, g] of Object.entries(catalog)) {
    assert.equal(id, [g.from, g.to, g.version].join("_"));
    assert.ok(g.from === "en" || g.to === "en");
    pairs.add(g.from + "_" + g.to);
    const keys = Object.keys(g.parts).sort();
    assert.deepEqual(
      keys,
      g.parts.vocab
        ? ["lex", "model", "vocab"]
        : ["lex", "model", "srcvocab", "trgvocab"],
    );
    distinct.add(
      keys.map((k) => g.parts[k].rawSha256 || g.parts[k].sha256).join(),
    );
    for (const p of Object.values(g.parts)) {
      assert.ok(p.path.startsWith("main-workspace/" + g.collection + "/"));
      assert.ok(p.size > 0);
      assert.match(p.sha256, /^[a-f0-9]{64}$/);
      if (g.collection === "translations-models-v2") {
        assert.match(p.rawSha256, /^[a-f0-9]{64}$/);
        assert.ok(p.rawSize > 0);
      }
    }
  }
  assert.equal(pairs.size, 116);
  assert.equal(distinct.size, 194);
  assert.equal(Object.keys(catalog).length, 377);
});
test("unpack rejects corrupt content without writing components", () => {
  const temp = mkdtempSync(join(tmpdir(), "translator-check-"));
  try {
    const archive = join(temp, "test.bin.gz"),
      out = join(temp, "out");
    writeFileSync(archive, gzipSync("broken"));
    assert.throws(
      () =>
        execFileSync(
          process.execPath,
          ["tools/unpack.js", "en_ru_2.1", archive, out],
          { stdio: "pipe" },
        ),
      /Command failed/,
    );
    assert.throws(() => readFileSync(join(out, "model.bin")), /ENOENT/);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});
