<h1 align="center">Local Neural Translator</h1>

<p align="center">Local translation for Node.js, Docker and Telegram Serverless</p>

<p align="center">
  <a href="https://github.com/Keshkov/local-neural-translator#deploy"><img src="https://raw.githubusercontent.com/Keshkov/local-neural-translator/main/docs/buttons/deploy.svg" height="38" alt="Deploy with Docker"></a>
  <a href="https://www.npmjs.com/package/local-neural-translator"><img src="https://raw.githubusercontent.com/Keshkov/local-neural-translator/main/docs/buttons/npm.svg" height="38" alt="npm"></a>
  <a href="https://github.com/users/Keshkov/packages/container/package/local-neural-translator"><img src="https://raw.githubusercontent.com/Keshkov/local-neural-translator/main/docs/buttons/docker.svg" height="38" alt="Docker"></a>
  <a href="https://github.com/Keshkov/local-neural-translator/releases/download/v0.3.0-alpha.7/translator-starter.zip"><img src="https://raw.githubusercontent.com/Keshkov/local-neural-translator/main/docs/buttons/telegram.svg" height="38" alt="Telegram ZIP"></a>
  <a href="https://github.com/Keshkov/local-neural-translator/blob/main/docs/SETUP.md"><img src="https://raw.githubusercontent.com/Keshkov/local-neural-translator/main/docs/buttons/docs.svg" height="38" alt="Docs"></a>
</p>

<p align="center">
  <a href="https://github.com/Keshkov/local-neural-translator/blob/main/README.ru.md">Русский</a> ·
  <a href="https://github.com/Keshkov/local-neural-translator/releases/tag/v0.3.0-alpha.7">Release 0.3.0-alpha.7</a> ·
  <a href="https://github.com/Keshkov/local-neural-translator/releases/download/v0.3.0-alpha.7/translator-starter.zip.sha256">SHA-256</a> ·
  <a href="https://github.com/Keshkov/local-neural-translator/blob/main/CATALOG.md">All 377 model versions</a>
</p>

Translate short messages in your application, through the REST API or in bots and Mini Apps on [Telegram Serverless](https://core.telegram.org/bots/serverless). Text stays where the translator runs. Download the models once to translate offline.


**58 language codes enabled by default** include English and 57 other codes. The library provides 114 direct directions. Two more are available in custom builds. This is an experimental release.

| Goal | Start here |
| --- | --- |
| Docker / REST API / offline | [Node.js 0.3.0-alpha.7](#local) |
| Node.js / TypeScript / npx | [npm](#npm) |
| Set up a new project | [Bot and CLI](#start) → [Copy files](#files) → [First translation](#test) |
| Translate in private chat | [Command with language selection](#bot) |
| Launch a translator inside Telegram | [Mini App](#app) |
| Integrate into an existing project | [Integration](#existing) · [API](#settings) |
| Choose languages and models | [Versions and sizes](#models) · [All 377 archives](CATALOG.md) |
| Build from source | [Development and tests](#build) · [Repository map](#repo) |
| Upgrade or troubleshoot | [Rollback](#update) · [Errors](#errors) |

### Mixed scripts

```js
await translate("you выглядишь очень странно", { to: "en", mixed: "preserve" });
await translate("明日は Zoom で会いましょう。", { to: "en", mixed: "smart" });
```

Pass `mixed` to `translate`, `detect`, `translateStep` or the `/translate` JSON body. Omit it for the original behavior. Both modes ignore recognized literals during detection and protect numbers, common wallet addresses, currency codes, URLs and handles during translation. `smart` lets the model adapt English words in context. `preserve` keeps Latin words and casing alongside Cyrillic, Chinese, Japanese and other supported scripts. It can retain grammatical errors such as `sleeps`. This is script detection, not a way to separate two Latin languages. For ambiguous text specify `from`. In separate Telegram steps protection applies per step, so an English pivot can lose the distinction between inserted and translated words. If placeholders fail, at most four fragments are translated separately.

<a id="deploy"></a>
## Deploy with Docker Compose

Save [compose.yaml](https://raw.githubusercontent.com/Keshkov/local-neural-translator/main/compose.yaml) in its own directory or open the root of your clone. With Docker Compose v2 or newer installed, run this command in that directory.

```sh
docker compose up -d --wait
```

The first run downloads the Linux x86-64 image and English ↔ Spanish models. Open `http://127.0.0.1:8080/health`. A response of `{"ok":true}` means the server is ready. The API is bound to the local machine.

To change languages, edit `command` in `compose.yaml`, for example to `["serve", "fr:ja", "ja:fr"]`, then rerun the command. See the [model table](#models) for codes and sizes.

In a `.env` file next to `compose.yaml`, set `TRANSLATOR_PORT=18080` if port 8080 is busy or `TRANSLATOR_OFFLINE=1` after downloading the models. Rerun the command after changes. Use `docker compose down` to stop the service and keep the cache.


<a id="local"></a>
## Local translation and REST API · Node.js 22+ · 0.3.0-alpha.7

Install from npm in your project directory. When migrating, change imports, CLI commands and scripts to `local-neural-translator`. Existing cached models can be reused.

```sh
npm install local-neural-translator
npx local-neural-translator models en:es fr:ja
npx local-neural-translator serve en:es fr:ja
```

The first CLI command stores models in `~/.cache/local-neural-translator`. Specify `source:target` pairs. The `fr:ja` route installs both `fr:en` and `en:ja`. Add reverse routes separately. You can also start with `serve` and list the pairs to fetch missing files on startup. Every file is checked for size and SHA-256.

For an isolated host, transfer the installed dependencies and cache. Use `MODEL_DIR` for a custom path and `OFFLINE=1` to block startup downloads. Run the installed CLI directly without internet access. Example for PowerShell.

```powershell
$env:OFFLINE = '1'
node node_modules/local-neural-translator/cli.js serve en:es fr:ja
```

From another terminal try the [Python client](examples/client.py), [PHP client](examples/client.php) or Bash.

```sh
curl -H 'Content-Type: application/json' -d '{"text":"Good morning!","from":"en","to":"es"}' http://127.0.0.1:8080/translate
```

```json
{"translation":"¡Buenos días!","from":"en","to":"es"}
```

`GET /health` checks process availability. `POST /translate` uses only cached files. Omit `from` for automatic detection. Default limits are 256 UTF-16 code units, 4096 bytes of JSON and one translation at a time. Errors 400, 413 and 415 indicate invalid input, an oversized body or unsupported request type. A busy service or model failure returns 503. The API has no built-in authentication. It is intended for trusted server clients, rejects requests with Origin and defaults to `127.0.0.1:8080` (`HOST`, `PORT`). Keep it off the public internet.

If port 8080 is busy, set `PORT=18080` and pass it to the client, e.g. `python examples/client.py 18080`.

### Docker

Pull the [Linux x86-64 image](https://github.com/users/Keshkov/packages/container/package/local-neural-translator) without signing in to GitHub. Pin a version for reproducible installs.

```sh
docker pull ghcr.io/keshkov/local-neural-translator:0.3.0-alpha.7
docker run --rm -v translator-models:/models ghcr.io/keshkov/local-neural-translator:0.3.0-alpha.7 models en:es fr:ja
docker run --rm -p 127.0.0.1:8080:8080 -v translator-models:/models:ro -e OFFLINE=1 ghcr.io/keshkov/local-neural-translator:0.3.0-alpha.7 serve en:es fr:ja
```

Initial downloads need network access. The named volume `translator-models` persists models across runs. Check the server in another terminal with `curl http://127.0.0.1:8080/health`.

Publishing a release, including a prerelease, triggers GitHub Actions to test and publish the version tag and `latest`. For a manual build use **Actions → Publish Docker image → Run workflow** and enter a published tag like `v0.3.0-alpha.7`. Updating `latest` is optional for manual runs.

To pull the latest build or build locally from the repository root, choose the corresponding command.

```sh
docker pull ghcr.io/keshkov/local-neural-translator:latest
docker build -t local-neural-translator .
```

### Node.js ESM

After installing models with the CLI, translate without HTTP. Set `directory` to override the default cache.

```mjs
import { createLocalTranslator } from "local-neural-translator/node";

const local = createLocalTranslator({ offline: true });
console.log(await local.translate("Bonjour.", { from: "fr", to: "ja" }));
```

Use `await createLocalTranslator().install('fr', 'ja')` to prefetch from code. The Node.js and Docker cache is separate from the Telegram Serverless runtime.


<a id="npm"></a>
## Install with npm · Node.js 22+ · ESM

Install the package from [npm](https://www.npmjs.com/package/local-neural-translator) in your project root. The current release is experimental (`0.3.0-alpha.7`).

```sh
npm install local-neural-translator
```

Package archive for installation without the npm registry [local-neural-translator-0.3.0-alpha.7.tgz](https://github.com/Keshkov/local-neural-translator/releases/download/v0.3.0-alpha.7/local-neural-translator-0.3.0-alpha.7.tgz)

```mjs
import { translate, route, languages } from "local-neural-translator";

console.log(languages);
console.log(route("fr", "ja")); // ["fr_en", "en_ja"]
console.log(await translate("Bonjour.", { from: "fr", to: "ja" }));
```

Save as `demo.mjs` and run `node demo.mjs`. Node.js runs both steps locally on your machine or server. Omit `from` for detection, or specify it for short messages. Models download from GitHub on demand with SHA-256 verification. The last model stays in memory. For local models use `createTranslator({ read })` with `read(file)` returning a Uint8Array or a promise of one. TypeScript declarations are included.

### Configuring limits

Telegram Serverless uses the fixed `telegramPreset`. Both `createTranslator` and `createLocalTranslator` retain the same defaults for compatibility. Override individual values with positive integers at creation time. Example for Node.js

```js
import { createLocalTranslator } from "local-neural-translator/node";

const { translate } = createLocalTranslator({
  maxChars: 1024,
  maxInputTokens: 128,
  maxOutputTokens: 160,
  maxCachedModels: 2,
});
```

| JS | Telegram | REST / Compose |
|---|---:|---|
| `maxChars` | 256 | `TRANSLATOR_MAX_CHARS` |
| `maxInputTokens` | 48 | `TRANSLATOR_MAX_INPUT_TOKENS` |
| `maxOutputTokens` | 64 | `TRANSLATOR_MAX_OUTPUT_TOKENS` |
| `maxCachedModels` | 1 | `TRANSLATOR_MAX_CACHED_MODELS` |

Each step checks UTF-16 length, input tokens including EOS and decoding steps. Long text is not split automatically. Two cached models allow both legs of an English pivot to stay in memory. The least recently used model is evicted first. Raising limits can increase memory use and latency.

Set REST environment variables before startup. The JSON body limit in bytes is `max(4096, 6 × maxChars + 1024)`. For Compose set these variables in `.env`.

**Telegram Serverless.** After [project setup](#start), choose one mode in the folder containing `tgcloud.jsonc`. Try a standalone task first.

```sh
npx local-neural-translator init task --dry-run
npx local-neural-translator init task
npx --yes @tgcloud/cli@0.3.0 run tasks/translate "{text:'Good morning!',from:'en',to:'ja'}"
```

For a new bot with the `/tr` command, choose `bot`. If `tgcloud/handlers/message.js` already exists, use `init lib` and [merge the command manually](#bot).

```sh
npx local-neural-translator init bot
```

| init | Creates under `tgcloud/` |
| --- | --- |
| `task` | `tasks/translate.js` |
| `lib` | `lib/translator.js` |
| `bot` | `lib/translator.js` + `handlers/message.js` (`/tr`) + `handlers/callback_query.js` |
| `endpoint` | `lib/translator.js` + `endpoints/translate.js` |

The installer only copies files and refuses to overwrite existing ones. For an existing handler use `lib` and merge the [bot example](#bot) manually. For Mini Apps add the [client](#app) and enforce permissions and quotas. Skip copying the same files from the ZIP. Review `npx --yes @tgcloud/cli@0.3.0 status` before deployment.

<a id="start"></a>
## 1. Create a test bot and connect the CLI

The commands use Windows PowerShell, Node.js 22 and CLI 0.3.0. On macOS or Linux you can copy files manually and use the same npx commands. For an existing linked project, skip initialization and read [Integration](#existing) first.

1. Install [Node.js](https://nodejs.org/), open a terminal and check `node --version` and `npm --version`.
2. Send `/newbot` to [@BotFather](https://t.me/BotFather). Choose a name and a unique bot username. Use a separate test bot to avoid disrupting existing update delivery.
3. In BotFather open your bot → **Serverless**, enable it and open **CLI Access → Access token**. This token is separate from the Bot API token.
4. Run this once in a new directory. Stay in the project root containing `tgcloud.jsonc` for the following commands.

```powershell
Set-Location $HOME
New-Item -ItemType Directory -Name translator-demo -ErrorAction Stop
Set-Location translator-demo
npx --yes @tgcloud/cli@0.3.0 init --no-git
npx --yes @tgcloud/cli@0.3.0 login
npx --yes @tgcloud/cli@0.3.0 status
```

Paste the token only into the hidden login prompt. Confirm the linked app is yours. Keep the token and `.tgcloud` out of chat, Git, static files and archives.

<a id="files"></a>
## 2. Download and copy only what you need

**Manual installation.** Extract the starter ZIP outside your project. Open the directory containing `tgcloud`, `site` and `START.md`. Copy the files listed below to matching paths. Avoid a nested `tgcloud/tgcloud` folder. To use the copy commands below with an existing download, run `$kit = Read-Host 'Extracted directory'` and paste the absolute path without quotes.

**PowerShell installation.** This downloads and verifies the archive, then extracts it into a new temporary directory. Keep this terminal open for subsequent commands that use `$kit`.

```powershell
$release = 'https://github.com/Keshkov/local-neural-translator/releases/download/v0.3.0-alpha.7'
$kit = Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path $kit -ErrorAction Stop | Out-Null
$zip = Join-Path $kit 'translator-starter.zip'
Invoke-WebRequest -UseBasicParsing "$release/translator-starter.zip" -OutFile $zip -ErrorAction Stop
Invoke-WebRequest -UseBasicParsing "$release/translator-starter.zip.sha256" -OutFile "$zip.sha256" -ErrorAction Stop
$expected = ((Get-Content -Raw "$zip.sha256") -split '\s+')[0]
if ((Get-FileHash $zip -Algorithm SHA256).Hash -ne $expected) { throw 'SHA-256 mismatch' }
Expand-Archive -LiteralPath $zip -DestinationPath $kit -ErrorAction Stop
Write-Output $kit
```

| Path in ZIP and project | Purpose |
| --- | --- |
| `tgcloud/tasks/translate.js` | Standalone test task with its own copy of the library |
| `tgcloud/lib/translator.js` | Shared library for handlers and endpoints |
| `tgcloud/handlers/message.js` | Private /tr and /ru commands |
| `tgcloud/handlers/callback_query.js` | Continue a translation when the button is tapped |
| `tgcloud/endpoints/translate.js` | Mini App server function |
| `site/index.html`, `site/mini-app.js` | Test page and browser helper |

The two files named `translate.js` serve different purposes. The library in the ZIP is already bundled. The repository root's `translator.js` imports other source files and will not work by itself.

<a id="test"></a>
## 3. Run a translation without deploying

Copy the standalone task. If the file exists, review it first. This example uses a synthetic message because the CLI displays arguments.

```powershell
if (Test-Path 'tgcloud/tasks/translate.js') { throw 'Task already exists' }
Copy-Item "$kit/tgcloud/tasks/translate.js" 'tgcloud/tasks/translate.js' -ErrorAction Stop
npx --yes @tgcloud/cli@0.3.0 run tasks/translate "{text:'Good morning!',from:'en',to:'ja'}"
```

Expect a `translation` value similar to **おはようございます!**. The command runs your local task on Telegram without publishing or sending messages. You can skip the task entirely for the bot and Mini App setups.

For a two-stage route try `"{text:'Bonjour.',from:'fr',to:'ja'}"`. If the result has `next`, the first translation is English. Use that text with the languages in `next` for the second call. The Mini App handles this automatically.

<a id="bot"></a>
## 4. Private chat and the /tr command

Send a command as a private message with two language codes and the text.

| Command | Result |
| --- | --- |
| `/tr en es Good morning!` | ¡Buenos días! |
| `/tr ja en おはようございます。` | Good morning. |
| `/tr fr ja Bonjour.` | Tap **Translate to Japanese** below the English text to receive the Japanese translation in a separate message |

For a fresh project install the library and inspect the scaffolded handler. Back it up only if it still contains the starter echo logic. For custom handlers see [section 6](#existing).

```powershell
if (Test-Path 'tgcloud/lib/translator.js') { throw 'Library already exists' }
Copy-Item "$kit/tgcloud/lib/translator.js" 'tgcloud/lib/translator.js' -ErrorAction Stop
Get-Content 'tgcloud/handlers/message.js'
```

```powershell
if (Test-Path 'message.before-translation.js') { throw 'Backup already exists' }
Copy-Item 'tgcloud/handlers/message.js' 'message.before-translation.js' -ErrorAction Stop
```

To build the starter ZIP from source, run `npm ci`, `npm run build` and `node tools/starter.js` in this checkout. Extract `dist/translator-starter.zip` and point `$kit` to the extracted directory.

Use **Default** callback query mode in the bot settings. Telegram passes a `CallbackQuery` to `handlers/callback_query.js`. The handler answers the tap and reads the English text from the message carrying the button. If that message is inaccessible, send the original command again. [TDLib callback query modes](https://github.com/tdlib/td/blob/61f2c63ee8aa0020f00d1d937b3eefb47a466767/td/generate/scheme/td_api.tl#L895-L905).

If your project already handles callback queries, dispatch only the `tr:` prefix to the new handler after your access checks. Keep your existing button routes.

```powershell
if (Test-Path 'tgcloud/handlers/callback_query.js') { throw 'Merge the existing callback handler first' }
Copy-Item "$kit/tgcloud/handlers/callback_query.js" 'tgcloud/handlers/callback_query.js' -ErrorAction Stop
Copy-Item "$kit/tgcloud/handlers/message.js" 'tgcloud/handlers/message.js' -ErrorAction Stop
```

Review the changes and confirm the linked bot.

```powershell
npx --yes @tgcloud/cli@0.3.0 status
npx --yes @tgcloud/cli@0.3.0 diff
```

**The next command deploys code.** Use explicit paths. A full push from an incomplete project can remove cloud modules missing locally.

```powershell
npx --yes @tgcloud/cli@0.3.0 push tgcloud/lib/translator.js tgcloud/handlers/message.js tgcloud/handlers/callback_query.js
npx --yes @tgcloud/cli@0.3.0 webhook
```

If the webhook shows **Out of sync** and Serverless should receive updates, run `npx --yes @tgcloud/cli@0.3.0 webhook sync`. This changes update delivery. Leave it alone if already **In sync**. Test /tr privately. This handler ignores /start and group messages.

<a id="app"></a>
## 5. Install the ready-made Mini App

Use a fresh project without an existing site. The Mini App needs the library, the endpoint and the two frontend files. It does not need a message handler.

```powershell
if (!(Test-Path 'tgcloud/lib/translator.js')) {
  Copy-Item "$kit/tgcloud/lib/translator.js" 'tgcloud/lib/translator.js' -ErrorAction Stop
}
if ((Get-FileHash 'tgcloud/lib/translator.js').Hash -ne (Get-FileHash "$kit/tgcloud/lib/translator.js").Hash) { throw 'Check library version' }
if ((Test-Path 'tgcloud/endpoints/translate.js') -or (Test-Path 'site')) { throw 'Check existing endpoint and site' }
Copy-Item "$kit/tgcloud/endpoints/translate.js" 'tgcloud/endpoints/translate.js' -ErrorAction Stop
Copy-Item "$kit/site" 'site' -Recurse -ErrorAction Stop
```

Open `tgcloud.jsonc`. In a new scaffold with only comments, set the following object. If other settings exist, merge only the static field and preserve all other settings.

```json
{ "static": { "source": "site" } }
```

```text
translator-demo/
├── tgcloud.jsonc
├── tgcloud/
│   ├── lib/translator.js
│   └── endpoints/translate.js
└── site/
    ├── index.html
    └── mini-app.js
```

The whole site folder is public. Never put tokens, server modules or configuration secrets there. The provided static page needs no build. Review the project before deploying.

```powershell
npx --yes @tgcloud/cli@0.3.0 status
npx --yes @tgcloud/cli@0.3.0 push tgcloud/lib/translator.js tgcloud/endpoints/translate.js site/
```

1. Copy the actual HTTPS URL printed by the CLI.
2. Open BotFather → Bot Settings → Menu Button or use `/setmenubutton`. Choose your bot, enter the URL and button label.
3. Launch the page from your bot in Telegram. Select **en** and **es** and press **Перевести** (Translate). To try two stages, choose **fr** and **ja** and enter “Bonjour.”. The example UI labels are in Russian.
4. A regular web browser lacks a verified Telegram session. Use the standalone task for tests outside Telegram.

The demo lets any signed-in Mini App user request translations. Apply authorization and rate limits on the server before public use. Read identity from the verified `ctx.initData.user`, never from request fields.

<a id="existing"></a>
## 6. Integrate with an existing project

Save pending changes and confirm you have the full local project. Run `npx --yes @tgcloud/cli@0.3.0 fetch`, then `status` and `diff` with the same CLI prefix. Reconcile differences first. Avoid blind pulls, resets or forced pushes.

**Existing bot.** Copy the bundled library to `tgcloud/lib/translator.js` and install the callback handler. If a callback handler exists, merge the `tr:` route after its access checks. Save the starter’s message handler as `tgcloud/lib/translateCommand.js` instead of overwriting your handler. Change its library import to `./translator.js`. Add this import at the top of your existing handler.

```js
import translateCommand from "../lib/translateCommand.js";
```

Place the following block inside the existing function after access checks and before its general reply. Use the actual name of the handler's first argument.

```js
if (message.chat?.type === "private" && /^\/tr(?:\s|$)/.test(message.text ?? "")) {
  return translateCommand(message);
}
```

Make sure the command is free and the message receives one reply. Review the diff, then publish.

```powershell
npx --yes @tgcloud/cli@0.3.0 push tgcloud/lib/translator.js tgcloud/lib/translateCommand.js tgcloud/handlers/message.js tgcloud/handlers/callback_query.js
```

**Existing Mini App.** Keep your own frontend and static settings. Install the library and endpoint. Copy `site/mini-app.js` beside your frontend module. If you rename the endpoint, update the name used by `Serverless.call`. Load [Telegram's SDK](https://core.telegram.org/bots/webapps#initializing-mini-apps) once in the HTML head before other scripts.

```html
<script src="https://telegram.org/js/telegram-web-app.js?65"></script>
```

Use a module and a text output element with ID `translation`. Keep the original visible on errors.

```js
import { translateMessage } from "./mini-app.js";
const output = document.getElementById("translation");
const original = "Bonjour.";
output.textContent = original;
try {
  output.textContent = await translateMessage(original, { from: "fr", to: "ja" });
} catch {
  output.textContent = original;
}
```

Build your frontend before deployment. For example, if the build script writes to the configured `dist` folder, run the commands below. Inspect its contents before uploading. The CLI does not build the frontend for you.

```powershell
npm run build
npx --yes @tgcloud/cli@0.3.0 push tgcloud/lib/translator.js tgcloud/endpoints/translate.js dist/
```

<a id="settings"></a>
## 7. Translation API

| Input or function | Behavior |
| --- | --- |
| `text` | Up to 256 UTF-16 units. Each step is limited to 48 input tokens including EOS and 64 decoding steps |
| `from` | Exact source code or `auto`. Prefer explicit codes for short or mixed text |
| `to` | Target code from the table. Case matters, including `zh-Hans` and `zh-Hant` |
| `translate(text, {from, to})` | Resolves to a string. Use for direct directions on Telegram. In Node.js it can also run both steps |
| `translateStep({text, from, to})` | One server invocation. Returns `translation` and optional `next` |
| `translateMessage(text, {from, to})` | Browser helper in `mini-app.js` that runs one or two calls and returns a string |
| `route(from, to)` and `detect(text)` | Library exports for checking a route or estimating the source language |

For French → Japanese, send the French text to the first step. If the result has `next`, pass `{text: result.translation, ...result.next}` to the next invocation. The English intermediate passes through the requesting Mini App. Running two models in one Telegram invocation exceeded the CPU budget during testing. Identical languages return the input unchanged.

Auto mode uses script rules and franc. Short Latin and Cyrillic phrases may default to English and Russian. Han-only text defaults to simplified Chinese. Specify traditional Chinese explicitly. Ambiguous text may require an explicit source. Check names, amounts, negation and repeated words against the original.

<a id="models"></a>
## Models and languages

English (`en`) is the hub. Each cell shows **Mozilla version · cold download in decimal MB** on the server. For French → Japanese read the right cell for `fr` and the left cell for `ja`. The two calls download about 75.83 MB in total with an empty cache.

- **×3** marks the combined size of three [raw modules](https://github.com/Keshkov/local-neural-translator/releases/tag/firefox-modules-001). Each is under 25 MB. Other directions use a single gzip.
- **α** requires explicit opt-in. **—** means there is no model in that direction.
- The [full catalog with download links](CATALOG.md) lists 377 versioned entries from two Mozilla collections, including 194 distinct sets of original components. You do not need to upload these archives to Telegram.

| Language | Code | From English | To English |
| --- | --- | --- | --- |
| Afrikaans | `af` | 3.0 · 25.63 | 3.0 · 26.01 |
| Arabic | `ar` | 3.0 · 24.91 | 3.0 · 25.90 |
| Azerbaijani | `az` | 3.1 · 25.12 | 3.1 · 25.74 |
| Belarusian | `be` | 3.0 · 24.63 | 3.1 · 25.27 |
| Bulgarian | `bg` | 3.0 · 25.41 | 3.0 · 25.01 |
| Bangla | `bn` | 3.0 · 14.86 | 3.0 · 15.36 |
| Bosnian | `bs` | 3.0 · 25.02 | 3.0 · 25.94 |
| Catalan | `ca` | 3.0 · 25.67 | 3.0 · 25.45 |
| Czech | `cs` | 3.0 · 25.49 | 3.0 · 25.73 |
| Danish | `da` | 3.0 · 14.70 | 3.0 · 15.09 |
| German | `de` | 3.0 · 25.72 | 3.0 · 25.44 |
| Greek | `el` | 3.0 · 14.58 | 3.0 · 14.96 |
| Spanish | `es` | 3.0 · 25.37 | 3.0 · 26.24 |
| Estonian | `et` | 3.0 · 25.23 | 3.0 · 25.52 |
| Basque | `eu` | 3.0 · 25.11 | 3.1 · 25.54 |
| Persian | `fa` | 3.0 · 15.20 | 3.0 · 15.42 |
| Finnish | `fi` | 3.0 · 24.87 | 3.0 · 25.93 |
| French | `fr` | 3.0 · 25.75 | 3.0 · 26.23 |
| Galician | `gl` | 3.1 · 25.44 | 3.1 · 25.65 |
| Gujarati | `gu` | 3.0 · 14.62 | 3.0 · 15.38 |
| Hebrew | `he` | 3.0 · 14.96 | 3.0 · 15.64 |
| Hindi | `hi` | 3.0 · 14.85 | 3.0 · 15.50 |
| Croatian | `hr` | 3.1 · 24.88 | 3.1 · 25.94 |
| Hungarian | `hu` | 3.1 · 25.10 | 3.1 · 25.43 |
| Indonesian | `id` | 3.0 · 14.61 | 3.0 · 15.21 |
| Icelandic | `is` | 3.0 · 24.97 | 3.0 · 25.65 |
| Italian | `it` | 3.0 · 26.51 | 3.0 · 26.23 |
| Japanese | `ja` | 3.0 · 49.60 ×3 | 3.1 · 54.77 ×3 |
| Kannada | `kn` | 3.0 · 14.87 | 3.0 · 15.65 |
| Korean | `ko` | 3.1 · 51.91 ×3 | 3.1 · 54.01 ×3 |
| Lithuanian | `lt` | 3.0 · 25.03 | 3.0 · 15.28 |
| Latvian | `lv` | 3.0 · 25.86 | 3.0 · 15.22 |
| Malayalam | `ml` | 3.0 · 14.30 | 3.0 · 15.54 |
| Marathi | `mr` | 3.0 · 24.73 | 3.0 · 25.05 |
| Malay | `ms` | 3.0 · 15.49 | 3.0 · 15.08 |
| Maltese | `mt` | — | 1.0a1 · 15.55 α |
| Norwegian Bokmål | `nb` | 3.0 · 15.32 | 3.0 · 15.91 |
| Dutch | `nl` | 3.0 · 25.95 | 3.0 · 25.67 |
| Norwegian Nynorsk | `nn` | — | 3.0a1 · 11.47 α |
| Polish | `pl` | 3.0 · 24.86 | 3.0 · 25.53 |
| Portuguese | `pt` | 3.0 · 25.86 | 3.0 · 25.60 |
| Romanian | `ro` | 3.0 · 14.45 | 3.0 · 15.27 |
| Russian | `ru` | 2.1 · 23.05 | 2.1 · 24.76 |
| Slovak | `sk` | 3.0 · 25.01 | 3.0 · 15.57 |
| Slovenian | `sl` | 3.0 · 24.80 | 3.0 · 26.26 |
| Albanian | `sq` | 3.0 · 15.37 | 3.0 · 15.17 |
| Serbian | `sr` | 3.0 · 24.73 | 3.1 · 25.94 |
| Swedish | `sv` | 3.0 · 15.09 | 3.0 · 15.41 |
| Tamil | `ta` | 3.1 · 25.08 | 3.0 · 26.38 |
| Telugu | `te` | 3.0 · 14.47 | 3.0 · 15.86 |
| Thai | `th` | 3.0 · 25.03 | 3.0 · 25.66 |
| Filipino | `tl` | 3.0 · 25.31 | 3.0 · 26.06 |
| Turkish | `tr` | 3.0 · 15.10 | 3.0 · 15.24 |
| Uyghur | `ug` | 3.1 · 25.64 | 3.1 · 25.66 |
| Ukrainian | `uk` | 3.0 · 24.86 | 3.0 · 14.88 |
| Urdu | `ur` | 3.0 · 24.59 | 3.1 · 25.12 |
| Vietnamese | `vi` | 3.0 · 26.88 | 3.0 · 15.18 |
| Simplified Chinese | `zh-Hans` | 3.0 · 51.93 ×3 | 3.1 · 54.56 ×3 |
| Traditional Chinese | `zh-Hant` | 3.0 · 49.46 ×3 | 3.0 · 51.82 ×3 |

**Model selection.** [routes.js](src/routes.js) and [manifest.js](src/manifest.js) pin the exact files. The original pair retains version 2.1. Other directions use the latest stable version in this snapshot, falling back to an opt-in alpha only where no stable version exists. A failed SHA-256 check stops loading. The eight large directions load a dictionary and two weight modules to avoid decompression overhead. Telegram [limits each response to 30 MB](https://core.telegram.org/bots/serverless#http-requests).

**Traffic and privacy.** GitHub receives the request for a model, including its direction and timing. The library sends no message text or user IDs to GitHub. Telegram processes the input. One translator instance caches its last model. A cold invocation may download the model again. No cron, database migrations, phone-side model installation or translation service credentials are required.

<a id="build"></a>
## Build and verification

For a custom build, clone the source outside your bot project.

```sh
git clone --branch v0.3.0-alpha.7 https://github.com/Keshkov/local-neural-translator.git translator-source
cd translator-source
npm ci
npm test
npm run build
```

Copy the required files from `dist/` according to section 2. Return to your bot project before running the Telegram CLI.

**Opt-in models.** For `mt → en` and `nn → en`, edit both calls in the root `translator.js` to use `createTranslator({fetch, allowAlpha:true})` and `route(from, to, {allowAlpha:true})`. Add these codes to the source selector only and rebuild. Supporting a new language outside the catalog requires checking its architecture, tokenizer and vocabularies.

**Testing.** Missing local models cause inference tests to skip. Place matching catalog archives under `assets/` with their published filenames. For modular directions place the .bin files in `assets/modules/`. See [model preparation](MODELS.md) for the original pair's filenames and the modular packaging tool.

- `node tools/smoke.js --local` uses installed archives. It expects all 24 files for the eight modular directions.
- `node tools/smoke.js` downloads all selected models and uses several GB of traffic.
- The [116-direction Node.js run](https://github.com/Keshkov/local-neural-translator/actions/runs/52549746942) returned nonempty output for each greeting. Some results repeated phrases or left them untranslated. This is a startup check, not a quality score.
- Single Telegram Serverless greeting tests across eight modular directions took approximately 2.9–4.4 seconds per step. No sustained load or physical device benchmark was performed.

<a id="repo"></a>
## Repository map

| Path | Purpose |
| --- | --- |
| [examples/](examples/) | Private chat handler, [endpoint](examples/endpoint.js), [client](examples/mini-app.js) and [page](examples/index.html) |
| [src/index.js](src/index.js), [src/detect.js](src/detect.js) | Routing, download, cache and language detection |
| [src/reader.js](src/reader.js), [src/engine.js](src/engine.js) | Model verification, vocabularies and inference |
| [catalog.json](catalog.json), [downloads.json](downloads.json) | Upstream Mozilla records, release URLs, sizes and checksums |
| [tools/](tools/), [test/](test/) | Packaging, extraction, build and tests |
| [LICENSE](LICENSE), [LICENSE.franc](LICENSE.franc) | MPL 2.0 project license and franc notice. Bundles include dependency notices |

This is an independent project. In [Issues](https://github.com/Keshkov/local-neural-translator/issues), include the version, language codes, synthetic example and error. Omit tokens, private messages and personal data.

<a id="update"></a>
## 8. Upgrade and rollback

1. Save your code and configuration outside published directories. Exclude credentials and record the working version.
2. Check new hashes and compare the example files with your changes. Update the shared library and the standalone task if used. Each contains a copy of the engine.
3. Review status and diff. Test in a sandbox and push only affected paths. If the cloud revision changed, fetch and inspect before continuing.
4. To roll back, restore the previous files and push those same paths. To restore the test bot's original echo handler after section 4, run the following.

```powershell
Copy-Item 'message.before-translation.js' 'tgcloud/handlers/message.js' -ErrorAction Stop
npx --yes @tgcloud/cli@0.3.0 push tgcloud/handlers/message.js
```

<a id="errors"></a>
## 9. Troubleshooting

| Symptom | Check |
| --- | --- |
| PowerShell blocks npx.ps1 | Use `npx.cmd` and `npm.cmd` |
| Missing project or module | Run from the directory with tgcloud.jsonc. Check paths, hidden .txt extensions and nested tgcloud folders |
| Login fails | Enable Serverless and use the CLI access token. Revoke exposed tokens in BotFather |
| Invalid JSON5 | Start with `run tasks/translate '{}'` and check quote marks |
| No reply | Verify the private chat, command name, deployed handler and webhook. Try /tr en es Hello |
| Mini App reports 401 or missing SDK | Use the bot's menu in Telegram. Check its URL, script order, endpoint name and deployment |
| Output unexpectedly in English | Check next and complete the second step |
| Unsupported direction or ambiguous source | Pass exact codes from the table and check opt-in requirements |
| HTTP or checksum error | Check GitHub access and release version. Keep verification enabled |
| CPU, memory or output limit | Shorten the message and use one model per invocation. Preserve the original on failure |
| Stale site | Check static.source, rebuild the frontend and publish the correct directory |

[Telegram Serverless reference](https://core.telegram.org/bots/serverless) · [Telegram Mini Apps](https://core.telegram.org/bots/webapps)

### Segmentation

With either mixed mode, known product names and lists of crypto tickers are preserved. English to Russian also uses a small speech recognition glossary. Ambiguous words outside lists still go to the model.

For long input, import `translationSegments` from the package root. Translate each `part.text` in order and append `part.gap` unchanged. The helper prefers paragraphs and sentences, preserves whitespace, and returns at most 16 parts. It does not enforce model token limits. Retry the same part on transient errors. Scope saved results to the reader, source version, target language and model version.
