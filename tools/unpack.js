import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";

const [id, file, out] = process.argv.slice(2);
const groups = JSON.parse(
  readFileSync(new URL("../catalog.json", import.meta.url)),
);
if (!Object.hasOwn(groups, id) || !file || !out) {
  throw Error(
    "Usage: node tools/unpack.js en_ru_2.1 archive.bin.gz NEW_DIRECTORY",
  );
}
const { parts } = groups[id];
const order = parts.vocab
  ? ["lex", "model", "vocab"]
  : ["lex", "model", "srcvocab", "trgvocab"];
const size = (name) => parts[name].rawSize ?? parts[name].size;
const total = order.reduce((sum, key) => sum + size(key), 0);
const bytes = gunzipSync(readFileSync(file), { maxOutputLength: total });
if (bytes.length !== total) throw Error("Archive length mismatch");
let offset = 0;
const outputs = order.map((name) => {
  const part = parts[name];
  const data = bytes.subarray(offset, offset + size(name));
  offset += data.length;
  const actual = createHash("sha256").update(data).digest("hex");
  if (actual !== (part.rawSha256 ?? part.sha256))
    throw Error("SHA-256 mismatch for " + name);
  return [name + (name.endsWith("vocab") ? ".spm" : ".bin"), data];
});
mkdirSync(out);
for (const [name, data] of outputs)
  writeFileSync(join(out, name), data, { flag: "wx" });
console.log(id, outputs.map(([name]) => name).join(", "));
