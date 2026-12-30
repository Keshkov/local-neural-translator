// Package only the public examples and release bundles. Do not copy project state.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { zipSync, strToU8 } from "fflate";

const files = {
  "START.ru.md": "docs/SETUP.ru.md",
  "START.md": "docs/SETUP.md",
  LICENSE: "LICENSE",
  "LICENSE.franc": "LICENSE.franc",
  "tgcloud/tasks/translate.js": "dist/translate.js",
  "tgcloud/lib/translator.js": "dist/translator.js",
  "tgcloud/handlers/message.js": "examples/tr.js",
  "tgcloud/handlers/callback_query.js": "examples/callback_query.js",
  "tgcloud/endpoints/translate.js": "examples/endpoint.js",
  "site/index.html": "examples/index.html",
  "site/mini-app.js": "examples/mini-app.js",
};
const hash = (b) => createHash("sha256").update(b).digest("hex");
const entries = {};
for (const [target, file] of Object.entries(files))
  entries[target] = readFileSync(file);
entries["SHA256SUMS"] = strToU8(
  Object.keys(entries)
    .map((k) => hash(entries[k]) + "  " + k + "\n")
    .join(""),
);
const zip = zipSync(entries, { level: 6, mtime: new Date(2020, 0, 1) });
writeFileSync("dist/translator-starter.zip", zip);
writeFileSync(
  "dist/translator-starter.zip.sha256",
  hash(zip) + "  translator-starter.zip\n",
);
