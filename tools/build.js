import { build } from "esbuild";
import { readFileSync } from "node:fs";
const banner = {
  js:
    "/*! MPL-2.0 | Source: https://github.com/Keshkov/tg-serverless-cloud-translator | Includes MIT dependencies\n" +
    ["fflate", "@noble/hashes"]
      .map(
        (n) =>
          n + "\n" + readFileSync("node_modules/" + n + "/LICENSE", "utf8"),
      )
      .join("\n") +
    "\n*/",
};
await build({
  entryPoints: { translate: "task.js", translator: "translator.js" },
  bundle: true,
  minify: true,
  format: "esm",
  target: "es2021",
  external: ["sdk"],
  outdir: "dist",
  banner,
});
