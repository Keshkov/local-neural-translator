import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import { route, languages } from "../src/index.js";

async function bot(t, translate) {
  const cwd = await mkdtemp(join(tmpdir(), "translator-bot-"));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  await writeFile(join(cwd, "package.json"), '{"type":"module"}');
  await writeFile(join(cwd, "tgcloud.jsonc"), "{}");
  execFileSync(
    process.execPath,
    [fileURLToPath(new URL("../cli.js", import.meta.url)), "init", "bot"],
    { cwd },
  );
  const sdk = join(cwd, "node_modules/sdk");
  await mkdir(sdk, { recursive: true });
  await writeFile(
    join(sdk, "package.json"),
    '{"type":"module","exports":"./index.js"}',
  );
  await writeFile(join(sdk, "index.js"), "export const api = {};");
  const { api } = await import(pathToFileURL(join(sdk, "index.js")));
  const sent = [],
    answers = [],
    calls = [];
  api.sendMessage = async (reply) => sent.push(reply);
  api.answerCallbackQuery = async (reply) => answers.push(reply);
  await writeFile(
    join(cwd, "tgcloud/lib/translator.js"),
    "export let route, translateStep; export function setup(r,t){ route=r; translateStep=t }",
  );
  const load = (path) => import(pathToFileURL(join(cwd, "tgcloud", path)));
  (await load("lib/translator.js")).setup(route, async (input) => {
    calls.push(input);
    return translate(input);
  });
  const message = (await load("handlers/message.js")).default;
  const callback = (await load("handlers/callback_query.js")).default;
  const chat = { id: 17, type: "private" };
  return {
    sent,
    answers,
    calls,
    command: (text) => message({ chat, text }),
    callback,
    query: () => ({
      id: "q",
      from: { id: chat.id },
      data: sent[0].reply_markup.inline_keyboard[0][0].callback_data,
      message: { ...sent[0], chat, from: { is_bot: true } },
    }),
  };
}

test("direct commands send the result without a keyboard", async (t) => {
  const b = await bot(t, () => ({ translation: "hello" }));
  await b.command("/tr fr en bonjour");
  await b.command("/ru Hello");
  assert.deepEqual(b.calls, [
    { text: "bonjour", from: "fr", to: "en" },
    { text: "Hello", from: "en", to: "ru" },
  ]);
  assert.deepEqual(b.sent, Array(2).fill({ chat_id: 17, text: "hello" }));
});

test("each supported English target gets a separate callback translation", async (t) => {
  const intermediate = "Hello!\nHow are you?";
  const b = await bot(t, ({ from, to }) =>
    from === "en"
      ? { translation: "done" }
      : { translation: intermediate, next: { from: "en", to } },
  );
  for (const to of languages) {
    try {
      if (!route("en", to).length) continue;
    } catch {
      continue;
    }
    b.sent.length = b.calls.length = 0;
    await b.command("/tr fr " + to + " Bonjour");
    assert.equal(b.calls.length, 1);
    const query = b.query();
    assert.equal(query.data, "tr:en:" + to);
    if (to === "ja")
      assert.equal(
        b.sent[0].reply_markup.inline_keyboard[0][0].text,
        "Translate to Japanese",
      );
    await b.callback(query);
    assert.deepEqual(b.calls[1], { from: "en", to, text: intermediate });
    assert.equal(b.sent[1].text, "done");
  }
});

test("invalid or unrelated callbacks cannot start the second step", async (t) => {
  const b = await bot(t, () => ({
    translation: "Hello",
    next: { from: "en", to: "ja" },
  }));
  await b.command("/tr fr ja Bonjour");
  for (const modify of [
    (q) => {
      q.data = "tr:en:de";
    },
    (q) => {
      q.message.chat = { id: 17, type: "group" };
    },
    (q) => {
      q.from.id = 42;
    },
    (q) => {
      delete q.message;
    },
    (q) => {
      delete q.message.text;
    },
    (q) => {
      q.message.from.is_bot = false;
    },
    (q) => {
      delete q.message.reply_markup;
    },
    ...["tr:en:xx", "tr:en:en", "tr:ja", "tr:en:ja:Hello"].map(
      (data) => (q) => {
        q.data = data;
        q.message.reply_markup = {
          inline_keyboard: [[{ callback_data: data }]],
        };
      },
    ),
  ]) {
    const q = b.query();
    modify(q);
    await b.callback(q);
    assert.match(b.answers.at(-1).text, /unavailable/);
  }
  const count = b.answers.length;
  await b.callback({ ...b.query(), data: "menu" });
  assert.equal(b.answers.length, count);
  assert.equal(b.calls.length, 1);
  assert.equal(b.sent.length, 1);
});

test("translation failures send a useful reply at either step", async (t) => {
  const b = await bot(t, ({ text }) => {
    if (text === "Bonjour")
      return { translation: "Hello", next: { from: "en", to: "ja" } };
    throw Error("model unavailable");
  });
  await b.command("/tr fr ja Bonjour");
  await b.callback(b.query());
  assert.match(b.sent[1].text, /unavailable/);
  await b.command("/tr en ja Hello");
  assert.match(b.sent[2].text, /shorter/);
  assert.equal(b.sent[2].reply_markup, undefined);
});
