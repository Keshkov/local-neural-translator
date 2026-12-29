import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
const hash = (b) => createHash("sha256").update(b).digest("hex");
const sources = JSON.parse(readFileSync("sources.json")),
  manifest = {};
mkdirSync("assets", { recursive: true });
for (const [pair, parts] of Object.entries(sources)) {
  const buffers = [];
  for (const kind of ["lex", "model", "vocab"]) {
    const { url, sha256 } = parts[kind],
      file = "assets/" + pair + "-" + kind;
    if (!existsSync(file)) {
      const r = await fetch(url);
      if (!r.ok) throw Error("HTTP " + r.status);
      const data = Buffer.from(await r.arrayBuffer());
      if (hash(data) !== sha256) throw Error(kind);
      writeFileSync(file, data);
    }
    const b = readFileSync(file);
    if (hash(b) !== sha256) throw Error(file);
    buffers.push(b);
  }
  const raw = Buffer.concat(buffers),
    gz = gzipSync(raw),
    file = pair + ".bin.gz";
  manifest[pair] = {
    file,
    lex: buffers[0].length,
    model: buffers[1].length,
    size: raw.length,
    bytes: gz.length,
    sha256: hash(gz),
  };
  writeFileSync("assets/" + file, gz);
}
writeFileSync(
  "src/manifest.js",
  "export default " + JSON.stringify(manifest, null, 2) + ";\n",
);
writeFileSync(
  "assets/SHA256SUMS",
  Object.values(manifest)
    .map((m) => m.sha256 + "  " + m.file + "\n")
    .join(""),
);
