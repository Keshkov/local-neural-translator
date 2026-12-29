# tg-serverless-cloud-translator

[Русский](README.ru.md) · [Download JavaScript](https://github.com/Keshkov/tg-serverless-cloud-translator/releases/tag/v0.1.0-alpha.1) · [Model files](https://github.com/Keshkov/tg-serverless-cloud-translator/releases/tag/models-v2.1)

[All Firefox models and download links](CATALOG.md) · 116 directions, 377 versioned archives. The bundled runtime supports English ↔ Russian 2.1.

Translate short English ↔ Russian messages inside [Telegram Serverless](https://core.telegram.org/bots/serverless). This experimental JavaScript implementation runs Mozilla 2.1 models on the CPU. No translation API key, VPS, WebAssembly or client-side model download is needed.

## Try it in a sandbox bot

1. Download **translate.js** from the code release and verify it against SHA256SUMS. Copy it to `tgcloud/tasks/translate.js` in a linked test project.
2. Run the command from that project. The default example translates “Good morning!” to “Доброе утро!”. It does not publish the task or send a bot message.

```sh
npx @tgcloud/cli@0.3.0 run tasks/translate '{}'
```

## Use the library

Copy **translator.js** into `tgcloud/lib/translator.js`. Import it from a task, handler or endpoint. The standalone task above already includes the library.

```js
import { translate } from "../lib/translator.js";

export default async function () {
  const translation = await translate("Доброе утро!", { from: "ru", to: "en" });
  return { translation };
}
```

See the [private bot command](examples/message.js), [Mini App endpoint](examples/endpoint.js) and [browser call](examples/mini-app.js). Only install these in a test bot first. The command replies to the sender. Enforce your own permissions and quotas before deployment. Keep the original text visible on errors.

## How it works

The server selects a language pair, streams one pinned gzip archive from GitHub Releases, verifies SHA-256, decompresses with fflate and performs greedy decoding in JavaScript. GitHub receives the model request, including the direction and request timing. The library never sends message text to the model host or logs messages. Telegram processes the input.

One translator instance reuses the latest model and shares a pending download for that pair. Separate invocations can start fresh. Budget **23.05 MB EN → RU** or **24.76 MB RU → EN** per cold download plus decompression and inference memory. Binary chunks from `response.body` worked in the tested runtime. The [SDK documentation](https://core.telegram.org/bots/serverless#http-requests) describes text responses, so verify your runtime before deployment. The loader rejects incompatible streams.

- Specify `to` and optionally `from` as `en` or `ru`. Auto mode assumes English for Latin letters and Russian for Cyrillic. Mixed scripts and inputs with no recognized letters require an explicit source.
- Limit each call to 256 UTF-16 units, 48 input tokens including EOS and 64 decoder steps. Split longer content at sentence boundaries. Do not rely on exact preservation of names, numbers, emoji or markup.
- Two synthetic CLI runs of the release task took 1.585 s EN → RU and 1.824 s RU → EN. These are individual greeting translations. Concurrency, sustained load and physical devices were not tested.

## Build and test

Use Node.js 22. For a local test with the published models, place both verified `.bin.gz` files in `assets/`. Without them the two inference tests skip.

```sh
npm ci
npm run build
npm test
node examples/offline.js
node examples/quality.js
```

The build produces both files in `dist/`. [Model sources, packaging and extension guide](MODELS.md). [MPL 2.0](LICENSE). Independent community project.
