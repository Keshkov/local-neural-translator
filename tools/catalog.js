import fs from "node:fs";
const groups = {};
for (const collection of ["translations-models", "translations-models-v2"]) {
  const { data } = JSON.parse(
    fs.readFileSync("assets/" + collection + ".json", "utf8"),
  );
  for (const r of data) {
    const from = r.fromLang || r.sourceLanguage,
      to = r.toLang || r.targetLanguage;
    const id = from + "_" + to + "_" + r.version;
    const item = (groups[id] ??= {
      from,
      to,
      version: r.version,
      channel: r.version.includes("a") ? "alpha" : "stable",
      collection,
      architecture: r.architecture || null,
      parts: {},
    });
    const a = r.attachment;
    if (
      item.parts[r.fileType] ||
      !a.location.startsWith("main-workspace/" + collection + "/")
    )
      throw Error(id);
    item.parts[r.fileType] = {
      path: a.location,
      size: a.size,
      sha256: a.hash,
      ...(r.decompressedHash
        ? { rawSize: r.decompressedSize, rawSha256: r.decompressedHash }
        : {}),
    };
  }
}
const entries = Object.entries(groups).sort(([a], [b]) => (a < b ? -1 : 1));
for (const [id, g] of entries) {
  if (
    !["lex,model,vocab", "lex,model,srcvocab,trgvocab"].includes(
      Object.keys(g.parts).sort().join(),
    )
  )
    throw Error(id);
}
fs.writeFileSync(
  "catalog.json",
  JSON.stringify(Object.fromEntries(entries), null, 2) + "\n",
);
console.log(entries.length);
