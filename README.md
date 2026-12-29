# tg-serverless-cloud-translator

**[Step-by-step setup](docs/SETUP.md)** · [Download starter ZIP](https://github.com/Keshkov/tg-serverless-cloud-translator/releases/download/v0.2.0-alpha.1/translator-starter.zip)

Try a standalone translation, a private bot command or a working Mini App page. The archive includes the guides and ready-to-copy files.

[Русский](README.ru.md) · [Download JavaScript](https://github.com/Keshkov/tg-serverless-cloud-translator/releases/tag/v0.2.0-alpha.1) · [Catalog](CATALOG.md) · [Large model modules](https://github.com/Keshkov/tg-serverless-cloud-translator/releases/tag/firefox-modules-001)

Translate short messages inside [Telegram Serverless](https://core.telegram.org/bots/serverless). JavaScript runs Firefox models on the server CPU. No translation API key or client-side model download is required. Experimental release.

**114 direct directions** between English and 57 other language codes are enabled. Maltese and Norwegian Nynorsk → English require `createTranslator({fetch, allowAlpha:true})` in a custom build. The reverse directions are unavailable. See [selected models](src/routes.js) and [English ↔ Russian 2.1](src/manifest.js).

## Standalone task

Verify **translate.js** against SHA256SUMS in the code release. Copy it to `tgcloud/tasks/translate.js` in a linked test project and run the following command there.

```sh
npx @tgcloud/cli@0.3.0 run tasks/translate '{}'
```

The test translates “Good morning!” to “Доброе утро!” without deploying or messaging anyone. Input fields are `text`, `from` and `to`. The task runs one model. For a route through English, the result contains the intermediate `translation` and `next` with the second step's languages.

## Library and Mini Apps

Copy **translator.js** to `tgcloud/lib/translator.js`. For a direct translation use this task or see the [private bot command](examples/message.js).

```js
import { translate } from "../lib/translator.js";
export default async function () {
  return { translation: await translate("Good morning!", { from: "en", to: "ja" }) };
}
```

For non-English pairs use [the endpoint](examples/endpoint.js) in `tgcloud/endpoints/translate.js` and [the client helper](examples/mini-app.js) in your Mini App. Call `await translateMessage("Доброе утро!", {to:"ja"})`. The helper calls the endpoint up to twice. The English intermediate text passes through the requesting Mini App. Both stages of inference run on the server. Apply permissions and quotas before deployment.

`translate` can run both models in one Node.js call. Loading two models in one Telegram invocation exceeded the CPU budget in testing. Use `translateStep` there and check `next` before displaying a result.

## Limits and privacy

- Explicit source codes are recommended. Auto detection uses script heuristics and franc. Short Latin and Cyrillic phrases may default to English and Russian. Han-only text defaults to zh-Hans. Use zh-Hant explicitly for traditional Chinese.
- Up to 256 UTF-16 units, 48 input tokens including EOS and 64 decoding steps per stage. Runtime limits may interrupt shorter messages. Keep the original visible. Greedy decoding can repeat words and change meaning. A second translation can amplify errors.
- GitHub receives the model request, including the direction and timing. Neither the message nor identifiers are included. Archives are checked against SHA-256. One model is cached per translator instance. Cold invocations download the model again.
- Eight large directions use three raw modules each. Every file fits within 25 MB. Combined downloads can exceed 50 MB. Binary streaming worked on the tested SDK, although the [documentation](https://core.telegram.org/bots/serverless#http-requests) describes text responses. Test your runtime.

## Development

Use Node.js 22. Run `npm ci`, `npm run build` and `npm test`. Bundles go to dist/. Local inference tests skip when archives are absent. Download enru.bin.gz and ruen.bin.gz to assets/ for `node examples/offline.js`. See [model preparation](MODELS.md) for all tests. [MPL 2.0](LICENSE).
