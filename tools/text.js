import { gzipSync } from "node:zlib";
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import manifest from "../src/manifest.js";
const sizes = {};
for (const [pair, m] of Object.entries(manifest)) {
  const part = (k) => readFileSync("assets/" + pair + "-" + k);
  sizes[pair] = [];
  for (const [name, data] of [
    ["dictionary", Buffer.concat([part("lex"), part("vocab")])],
    ["weights", part("model")],
  ]) {
    const gz = gzipSync(data, { level: 9 }),
      file = pair + "-" + name + ".txt",
      text = gz.toString("base64");
    if (text.length > 30000000) throw Error("Asset too large");
    writeFileSync("assets/" + file, text);
    sizes[pair].push({
      file,
      bytes: gz.length,
      size: data.length,
      sha256: createHash("sha256").update(gz).digest("hex"),
    });
    console.log(file, text.length);
  }
}
writeFileSync(
  "src/text-assets.js",
  "export default " + JSON.stringify(sizes, null, 2) + ";\n",
);
