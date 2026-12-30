# Telegram Serverless translator · 0.3.0-alpha.5

[Подробная инструкция на русском](https://github.com/Keshkov/local-neural-translator/blob/main/docs/SETUP.ru.md) · [Download the starter ZIP](https://github.com/Keshkov/local-neural-translator/releases/download/v0.3.0-alpha.5/translator-starter.zip) · [SHA-256](https://github.com/Keshkov/local-neural-translator/releases/download/v0.3.0-alpha.5/translator-starter.zip.sha256)

## Start in a sandbox

Install Node.js 22. Create a test bot via /newbot in [BotFather](https://t.me/BotFather), enable Serverless and obtain the token under Serverless → CLI Access. Keep the token and .tgcloud private. For a new empty project run the following commands. For an existing linked project, skip initialization and use its complete working directory.

```sh
mkdir translator-demo
cd translator-demo
npx --yes @tgcloud/cli@0.3.0 init --no-git
npx --yes @tgcloud/cli@0.3.0 login
npx --yes @tgcloud/cli@0.3.0 status
```

Verify the ZIP against its SHA-256 and extract it **outside** the project. Copy only the listed files to matching paths under the project root. Do not copy the repository source modules in place of release bundles. No model files or compilation are needed. Save existing files before editing. A full push can delete cloud files missing locally. The commands below target specific paths.

## Try a translation

Copy only `tgcloud/tasks/translate.js`. Run the following in the linked project. The default response translates “Good morning!” to “Доброе утро!”. It does not publish or message anyone.

```sh
npx --yes @tgcloud/cli@0.3.0 run tasks/translate '{}'
```

## Private bot command

To try the button before the next release, run `npm ci`, `npm run build` and `node tools/starter.js` in this checkout. Extract `dist/translator-starter.zip` and point `$kit` to the extracted directory.

Use **Default** callback query mode in the bot settings. Telegram passes a `CallbackQuery` to `handlers/callback_query.js`. The handler answers the tap and reads the English text from the message carrying the button. If that message is inaccessible, send the original command again. [TDLib callback query modes](https://github.com/tdlib/td/blob/61f2c63ee8aa0020f00d1d937b3eefb47a466767/td/generate/scheme/td_api.tl#L895-L905).

If your project already handles callback queries, dispatch only the `tr:` prefix to the new handler after your access checks. Keep your existing button routes.

Copy `tgcloud/handlers/callback_query.js` and `tgcloud/lib/translator.js`, then replace only a fresh scaffold's echo handler with `tgcloud/handlers/message.js`. For an existing bot, merge the command after your access checks. Publish after reviewing the diff.

```sh
npx --yes @tgcloud/cli@0.3.0 diff
npx --yes @tgcloud/cli@0.3.0 push tgcloud/lib/translator.js tgcloud/handlers/message.js tgcloud/handlers/callback_query.js
npx --yes @tgcloud/cli@0.3.0 webhook
```

If out of sync and Serverless should own the webhook, run `npx --yes @tgcloud/cli@0.3.0 webhook sync`. This changes update delivery. Try `/tr en es Hello` for a direct translation. Send `/tr fr ja Bonjour` and tap **Translate to Japanese** for the second step. The existing `/ru Good morning!` shortcut also works.

## Mini App

Copy `tgcloud/lib/translator.js`, `tgcloud/endpoints/translate.js` and the complete `site` directory. Do not overwrite an existing frontend. In a new project set the following in tgcloud.jsonc, preserving any other settings.

```json
{ "static": { "source": "site" } }
```

```sh
npx --yes @tgcloud/cli@0.3.0 push tgcloud/lib/translator.js tgcloud/endpoints/translate.js site/
```

Set the HTTPS URL printed by the CLI in BotFather → Bot Settings → Menu Button. Open it from Telegram. The sample UI is in Russian. Press **Перевести** to translate. Test with synthetic text only. Add authorization and rate limits before opening the endpoint to others.

For an existing frontend import `translateMessage` from the client module site/mini-app.js and load the [Telegram SDK](https://core.telegram.org/bots/webapps#initializing-mini-apps) before your scripts. Keep your existing static settings and rebuild your frontend before pushing it. For non-English pairs the helper passes the English intermediate text through the requesting Mini App. Server-side callers of translateStep must handle the optional next field. Prefer explicit language codes for short messages. Retain the original on errors.

Upgrade by backing up your own files, checking the new release hashes, testing in a sandbox and deploying only the changed paths. To roll back, restore your previous files and push the same paths. [Official CLI documentation](https://core.telegram.org/bots/serverless).
