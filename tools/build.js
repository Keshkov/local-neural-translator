import { build } from "esbuild";
import { readFileSync } from "node:fs";
const banner = {
  js:
    "/*! MPL-2.0 | Source: https://github.com/Keshkov/tg-serverless-cloud-translator | Includes MIT dependencies\n" +
    [
      "fflate",
      "@noble/hashes",
      "franc",
      "collapse-white-space",
      "n-gram",
      "trigram-utils",
    ]
      .map(
        (n) =>
          n +
          "\n" +
          readFileSync(
            n === "franc"
              ? "LICENSE.franc"
              : "node_modules/" +
                  n +
                  (["fflate", "@noble/hashes"].includes(n)
                    ? "/LICENSE"
                    : "/license"),
            "utf8",
          ),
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
