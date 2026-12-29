import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { homedir } from "node:os";
import {
  createTranslator,
  route,
  pairs,
  download,
  releaseTag,
} from "./src/index.js";

export function createLocalTranslator({
  directory = join(homedir(), ".cache", "local-neural-translator"),
  offline = false,
  allowAlpha = false,
  maxChars,
  maxInputTokens,
  maxOutputTokens,
  maxCachedModels,
  fetch: fetcher = (url) => fetch(url, { signal: AbortSignal.timeout(120000) }),
} = {}) {
  const files = new Map();
  for (const model of Object.values(pairs)) {
    for (const part of model.parts ?? [model])
      files.set(part.file, { part, tag: releaseTag(model) });
  }
  const pending = new Map();
  async function load(name) {
    const { part, tag } = files.get(name);
    const target = join(directory, name);
    const valid = (data) =>
      data.length === part.bytes &&
      createHash("sha256").update(data).digest("hex") === part.sha256;
    try {
      const data = await readFile(target);
      if (valid(data)) return data;
    } catch (e) {
      if (e.code !== "ENOENT") throw e;
    }
    if (offline) throw Error("Missing or corrupt offline model: " + name);
    await mkdir(directory, { recursive: true });
    const data = await download(fetcher, part, tag);
    if (!valid(data)) throw Error("Model checksum mismatch: " + name);
    const tmp = target + "." + randomUUID() + ".tmp";
    await writeFile(tmp, data, { flag: "wx", mode: 0o600 }).catch(async (e) => {
      if (e.code !== "EEXIST") await unlink(tmp).catch(() => {});
      throw e;
    });
    try {
      await rename(tmp, target);
    } catch (e) {
      await unlink(tmp).catch(() => {});
      throw e;
    }
    return data;
  }
  function read(name) {
    if (!pending.has(name))
      pending.set(
        name,
        load(name).finally(() => pending.delete(name)),
      );
    return pending.get(name);
  }
  async function install(from, to) {
    const names = [];
    for (const key of route(from, to, { allowAlpha })) {
      const model = pairs[key];
      for (const part of model.parts ?? [model]) {
        await read(part.file);
        names.push(part.file);
      }
    }
    return names;
  }
  return {
    install,
    translate: createTranslator({
      read,
      allowAlpha,
      maxChars,
      maxInputTokens,
      maxOutputTokens,
      maxCachedModels,
    }),
  };
}
