import fs from "node:fs";
const catalog = JSON.parse(fs.readFileSync("catalog.json"));
const assets = JSON.parse(fs.readFileSync("assets/release.json")).flat();
const tag = "firefox-models-001";
const link =
  "https://github.com/Keshkov/tg-serverless-cloud-translator/releases/download/" +
  tag +
  "/";
const index = {},
  groups = new Map(),
  codes = new Set();
for (const [id, g] of Object.entries(catalog)) {
  const filename = id + ".bin.gz",
    a = assets.find((x) => x.name === filename);
  if (!a || a.state !== "uploaded" || !/^sha256:[0-9a-f]{64}$/.test(a.digest))
    throw Error(id);
  const pair = g.from + " → " + g.to;
  codes.add(g.from);
  codes.add(g.to);
  const entry = {
    from: g.from,
    to: g.to,
    version: g.version,
    channel: g.channel,
    bytes: a.size,
    sha256: a.digest.slice(7),
    url: link + filename,
  };
  index[id] = entry;
  if (!groups.has(pair)) groups.set(pair, []);
  groups.get(pair).push(entry);
}
const rows = [];
for (const [pair, entries] of groups) {
  const column = (channel) =>
    entries
      .filter((e) => e.channel === channel)
      .sort((a, b) =>
        b.version.localeCompare(a.version, "en", { numeric: true }),
      )
      .map(
        (e) =>
          "[" +
          e.version +
          " · " +
          (e.bytes / 1e6).toFixed(2) +
          " MB" +
          (e.bytes > 30000000 ? " †" : "") +
          "](" +
          e.url +
          ")",
      )
      .join(" / ") || "—";
  rows.push(
    "| " + pair + " | " + column("stable") + " | " + column("alpha") + " |",
  );
}
const over = Object.values(index).filter((e) => e.bytes > 30000000).length;
const header = fs
  .readFileSync("tools/guide.md", "utf8")
  .replace("{large}", String(over));
fs.writeFileSync(
  "CATALOG.md",
  header.trimEnd() + "\n" + rows.join("\n") + "\n",
);
fs.writeFileSync("downloads.json", JSON.stringify(index, null, 2) + "\n");
console.log({
  codes: codes.size,
  pairs: groups.size,
  versions: Object.keys(index).length,
  over,
});
