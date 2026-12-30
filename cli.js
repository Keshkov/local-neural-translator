#!/usr/bin/env node
import {
  copyFileSync,
  constants,
  lstatSync,
  mkdirSync,
  statSync,
} from "node:fs";
import { join } from "node:path";

const callback = ["examples/callback_query.js", "handlers/callback_query.js"];
const files = {
  lib: ["dist/translator.js", "lib/translator.js"],
  task: ["dist/translate.js", "tasks/translate.js"],
  bot: ["examples/tr.js", "handlers/message.js"],
  endpoint: ["examples/endpoint.js", "endpoints/translate.js"],
};
const args = process.argv.slice(2);
if (["models", "serve"].includes(args[0])) {
  try {
    const { run } = await import("./server.js");
    await run(args);
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
} else if (!args.length || args[0] === "--help") {
  console.log(
    "local-neural-translator models en:es fr:ja | serve [en:es ...]",
  );
  console.log(
    "local-neural-translator init [lib|task|bot|endpoint] [--dry-run]",
  );
} else {
  try {
    const dry = args.includes("--dry-run");
    const [command, mode = "lib", ...rest] = args.filter(
      (x) => x !== "--dry-run",
    );
    if (command !== "init" || !Object.hasOwn(files, mode) || rest.length)
      throw Error("Invalid arguments. See --help");
    if (!lstatSync("tgcloud.jsonc", { throwIfNoEntry: false })?.isFile())
      throw Error("Run in a Telegram Serverless project with tgcloud.jsonc");
    const plan = ["bot", "endpoint"].includes(mode) ? ["lib", mode] : [mode];
    const copies = [];
    const entries = plan.map((key) => files[key]);
    if (mode === "bot") entries.push(callback);
    for (const [source, relative] of entries) {
      const url = new URL(source, import.meta.url);
      if (!statSync(url).isFile()) throw Error("Missing " + source);
      const dir = join("tgcloud", relative.split("/")[0]);
      for (const name of ["tgcloud", dir]) {
        const info = lstatSync(name, { throwIfNoEntry: false });
        if (info && !info.isDirectory())
          throw Error("Expected directory " + name);
      }
      const target = join("tgcloud", relative);
      if (lstatSync(target, { throwIfNoEntry: false }))
        throw Error("Already exists: " + target);
      copies.push({ url, dir, target });
    }
    for (const { url, dir, target } of copies) {
      if (!dry) {
        mkdirSync(dir, { recursive: true });
        copyFileSync(url, target, constants.COPYFILE_EXCL);
      }
      console.log(dry ? "Would create" : "Created", target);
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
