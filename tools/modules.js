import fs from "node:fs";
import { gzipSync, gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { tensorTable } from "../src/reader.js";
const catalog = JSON.parse(fs.readFileSync("catalog.json")),
  downloads = JSON.parse(fs.readFileSync("downloads.json"));
const digest = (b) => createHash("sha256").update(b).digest("hex");
const routes = {};
for (const [id, g] of Object.entries(catalog)) {
  const key = g.from + "_" + g.to,
    prev = routes[key];
  if (["en_ru", "ru_en"].includes(key)) continue;
  if (
    prev &&
    (prev.alpha !== (g.channel === "alpha")
      ? !prev.alpha
      : prev.id.localeCompare(id, "en", { numeric: true }) >= 0)
  )
    continue;
  const len = (p) => p.rawSize ?? p.size;
  const d = downloads[id];
  routes[key] = {
    id,
    alpha: g.channel === "alpha",
    lex: len(g.parts.lex),
    model: len(g.parts.model),
    src: len(g.parts.srcvocab ?? g.parts.vocab),
    file: id + ".bin.gz",
    bytes: d.bytes,
    sha256: d.sha256,
    size: Object.values(g.parts).reduce((n, p) => n + len(p), 0),
  };
}
fs.mkdirSync("assets/modules", { recursive: true });
for (const meta of Object.values(routes)) {
  if (meta.bytes <= 30000000) continue;
  const archive = fs.readFileSync("assets/" + meta.file);
  if (digest(archive) !== meta.sha256) throw Error(meta.id);
  const raw = gunzipSync(archive),
    end = meta.lex + meta.model;
  const model = raw.subarray(meta.lex, end);
  const separate = meta.src + end !== raw.length;
  const table = tensorTable(model);
  const marker = table.find(
    (t) => t.name === (separate ? "encoder_Wemb" : "decoder_ff_logit_out_b"),
  );
  if (!marker) throw Error(meta.id);
  const pieces = {
    dictionary: Buffer.concat([raw.subarray(0, meta.lex), raw.subarray(end)]),
    [separate ? "decoder" : "embeddings"]: model.subarray(0, marker.offset),
    [separate ? "encoder" : "network"]: model.subarray(marker.offset),
  };
  meta.parts = [];
  for (const [role, data] of Object.entries(pieces)) {
    const file = meta.id + "-" + role + ".gz",
      gz = gzipSync(data);
    if (gz.length > 30000000 || !gunzipSync(gz).equals(data)) throw Error(file);
    fs.writeFileSync("assets/modules/" + file, gz);
    meta.parts.push({
      file,
      size: data.length,
      bytes: gz.length,
      sha256: digest(gz),
    });
  }
  console.log(
    meta.id,
    meta.parts.map((p) => p.bytes),
  );
}
fs.writeFileSync(
  "src/routes.js",
  "export default " + JSON.stringify(routes, null, 2) + ";\n",
);
fs.writeFileSync(
  "assets/modules/SHA256SUMS",
  Object.values(routes)
    .flatMap((m) => m.parts ?? [])
    .map((p) => p.sha256 + "  " + p.file + "\n")
    .join(""),
);
