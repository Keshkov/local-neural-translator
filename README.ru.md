<h1 align="center">Local Neural Translator</h1>

<p align="center">Локальный перевод для Node.js, Docker и Telegram Serverless</p>

<p align="center">
  <a href="https://github.com/Keshkov/local-neural-translator/blob/main/README.ru.md#deploy"><img src="https://raw.githubusercontent.com/Keshkov/local-neural-translator/main/docs/buttons/deploy-ru.svg" height="38" alt="Запуск в Docker"></a>
  <a href="https://www.npmjs.com/package/local-neural-translator"><img src="https://raw.githubusercontent.com/Keshkov/local-neural-translator/main/docs/buttons/npm.svg" height="38" alt="npm"></a>
  <a href="https://github.com/users/Keshkov/packages/container/package/local-neural-translator"><img src="https://raw.githubusercontent.com/Keshkov/local-neural-translator/main/docs/buttons/docker.svg" height="38" alt="Docker"></a>
  <a href="https://github.com/Keshkov/local-neural-translator/releases/download/v0.3.0-alpha.6/translator-starter.zip"><img src="https://raw.githubusercontent.com/Keshkov/local-neural-translator/main/docs/buttons/telegram.svg" height="38" alt="Telegram ZIP"></a>
  <a href="https://github.com/Keshkov/local-neural-translator/blob/main/docs/SETUP.ru.md"><img src="https://raw.githubusercontent.com/Keshkov/local-neural-translator/main/docs/buttons/docs-ru.svg" height="38" alt="Инструкция"></a>
</p>

<p align="center">
  <a href="https://github.com/Keshkov/local-neural-translator/blob/main/README.md">English</a> ·
  <a href="https://github.com/Keshkov/local-neural-translator/releases/tag/v0.3.0-alpha.6">Релиз 0.3.0-alpha.6</a> ·
  <a href="https://github.com/Keshkov/local-neural-translator/releases/download/v0.3.0-alpha.6/translator-starter.zip.sha256">SHA-256</a> ·
  <a href="https://github.com/Keshkov/local-neural-translator/blob/main/CATALOG.md">Все 377 моделей и версий</a>
</p>

Переводите короткие сообщения в своём приложении, через REST API или в боте и Mini App на [Telegram Serverless](https://core.telegram.org/bots/serverless). Текст обрабатывается там, где запущен переводчик. Для автономной работы заранее загрузите нужные модели.


**58 языковых кодов в готовой версии** включают английский и 57 других кодов. Доступны 114 прямых направлений. Ещё два направления можно включить в собственной сборке. Версия экспериментальная.

| Что хотите сделать | Куда перейти |
| --- | --- |
| Docker / REST API / offline | [Node.js 0.3.0-alpha.6](#local) |
| Node.js / TypeScript / npx | [npm](#npm) |
| Установить с нуля | [Бот и CLI](#start) → [Копирование](#files) → [Первый перевод](#test) |
| Переводить в личном чате | [Команда с выбором языков](#bot) |
| Открыть переводчик из Telegram | [Готовая Mini App](#app) |
| Добавить в своё приложение | [Интеграция](#existing) · [Параметры](#settings) |
| Выбрать язык или модель | [Список и размеры](#models) · [Все 377 архивов](CATALOG.md) |
| Собрать из исходников | [Разработка и тесты](#build) · [Устройство репозитория](#repo) |
| Обновить или починить | [Откат](#update) · [Ошибки](#errors) |

### Смешанные языки

```js
await translate("you выглядишь очень странно", { to: "en", mixed: "preserve" });
await translate("明日は Zoom で会いましょう。", { to: "en", mixed: "smart" });
```

Передайте `mixed` в `translate`, `detect`, `translateStep` или JSON запроса `/translate`. Без параметра поведение прежнее. Оба режима исключают распознанные реквизиты из определения языка и защищают числа, распространённые адреса кошельков, коды валют, ссылки и упоминания. В `smart` модель может адаптировать английские слова по контексту. В `preserve` латинские слова сохраняют написание и регистр рядом с кириллицей, китайскими или японскими символами и другими поддерживаемыми письменностями. Ошибки вроде `sleeps` могут остаться. Два языка на латинице так не разделить. В неоднозначных случаях задайте `from`. В Telegram при отдельных вызовах защита действует в пределах шага. После перевода на промежуточный английский исходные вставки могут стать неотличимы от переведённых слов. При потере меток отдельно переводятся максимум четыре фрагмента.

<a id="deploy"></a>
## Запуск через Docker Compose

Сохраните [compose.yaml](https://raw.githubusercontent.com/Keshkov/local-neural-translator/main/compose.yaml) в отдельную папку или откройте корень клонированного репозитория. С установленным Docker Compose v2 или новее выполните в этой папке одну команду.

```sh
docker compose up -d --wait
```

При первом запуске Docker скачает образ для Linux x86-64 и модели для перевода между английским и испанским в обе стороны. Откройте `http://127.0.0.1:8080/health`. Ответ `{"ok":true}` означает, что сервер готов. API доступен только на этом компьютере.

В файле `compose.yaml` измените направления в `command`, например на `["serve", "fr:ja", "ja:fr"]`, и повторите запуск. В [таблице моделей](#models) указаны коды и размеры.

В файле `.env` рядом с `compose.yaml` можно задать `TRANSLATOR_PORT=18080`, если порт 8080 занят, или `TRANSLATOR_OFFLINE=1` после загрузки нужных моделей. Повторите запуск после изменений. Команда `docker compose down` остановит сервис и сохранит кеш.


<a id="local"></a>
## Локальный перевод и REST API · Node.js 22+ · 0.3.0-alpha.6

Установите пакет из npm в папке проекта. При переходе со старого пакета замените имя в импортах, командах и скриптах на `local-neural-translator`. Кеш моделей можно использовать повторно.

```sh
npm install local-neural-translator
npx local-neural-translator models en:es fr:ja
npx local-neural-translator serve en:es fr:ja
```

Первая команда CLI сохраняет модели в `~/.cache/local-neural-translator`. Направление задаётся как `откуда:куда`. Для `fr:ja` автоматически загружаются `fr:en` и `en:ja`. Обратные направления добавляйте отдельно. Можно сразу запустить `serve` с парами, чтобы скачать недостающие файлы при старте. Каждый файл проверяется по размеру и SHA-256.

Для изолированной машины перенесите установленные зависимости и папку моделей. Задайте `MODEL_DIR` для другого пути и `OFFLINE=1` для запрета загрузок при запуске. Для работы без интернета вызывайте уже установленный CLI напрямую. Пример для PowerShell.

```powershell
$env:OFFLINE = '1'
node node_modules/local-neural-translator/cli.js serve en:es fr:ja
```

Для проверки во втором терминале запустите [пример Python](examples/client.py) или [пример PHP](examples/client.php). Пример для Bash.

```sh
curl -H 'Content-Type: application/json' -d '{"text":"Good morning!","from":"en","to":"es"}' http://127.0.0.1:8080/translate
```

```json
{"translation":"¡Buenos días!","from":"en","to":"es"}
```

`GET /health` проверяет доступность процесса. `POST /translate` использует только файлы из кеша. Поле `from` можно опустить для автоопределения. По умолчанию действуют ограничения в 256 единиц UTF-16, 4096 байт JSON и один перевод одновременно. Ошибки 400, 413 и 415 означают ошибку параметров, слишком большое тело или неподдерживаемый тип запроса. При занятости или сбое модели возвращается 503. Встроенной авторизации нет. Сервис предназначен для доверенных серверных клиентов, отклоняет запросы с Origin и слушает `127.0.0.1:8080` по умолчанию (`HOST`, `PORT`). Не открывайте порт в интернет.

Если порт 8080 занят, задайте `PORT=18080` и передайте номер клиенту, например `python examples/client.py 18080`.

### Docker

Готовый [образ для Linux x86-64](https://github.com/users/Keshkov/packages/container/package/local-neural-translator) можно скачать без входа в GitHub. Для воспроизводимой установки закрепите версию.

```sh
docker pull ghcr.io/keshkov/local-neural-translator:0.3.0-alpha.6
docker run --rm -v translator-models:/models ghcr.io/keshkov/local-neural-translator:0.3.0-alpha.6 models en:es fr:ja
docker run --rm -p 127.0.0.1:8080:8080 -v translator-models:/models:ro -e OFFLINE=1 ghcr.io/keshkov/local-neural-translator:0.3.0-alpha.6 serve en:es fr:ja
```

Для первого запуска нужна сеть. Том `translator-models` сохраняет модели между запусками. Проверка сервера во втором терминале — `curl http://127.0.0.1:8080/health`.

При публикации релиза, включая предварительный, GitHub Actions проверяет сборку и публикует образ с тегами версии и `latest`. Для ручной сборки выберите **Actions → Publish Docker image → Run workflow**, укажите опубликованный тег вида `v0.3.0-alpha.6`. Обновление `latest` при ручном запуске нужно отметить отдельно.

Для получения последней сборки или локальной сборки из корня репозитория используйте соответствующую команду.

```sh
docker pull ghcr.io/keshkov/local-neural-translator:latest
docker build -t local-neural-translator .
```

### Node.js ESM

После установки моделей через CLI можно работать без HTTP. Параметр `directory` задаёт путь вместо стандартного кеша.

```mjs
import { createLocalTranslator } from "local-neural-translator/node";

const local = createLocalTranslator({ offline: true });
console.log(await local.translate("Bonjour.", { from: "fr", to: "ja" }));
```

Для программной загрузки используйте `await createLocalTranslator().install('fr', 'ja')`. Кеш Node.js и Docker не меняет механизм загрузки моделей в Telegram Serverless.


<a id="npm"></a>
## Установка через npm · Node.js 22+ · ESM

В корне проекта установите пакет из [npm](https://www.npmjs.com/package/local-neural-translator). Текущий выпуск — экспериментальная версия `0.3.0-alpha.6`.

```sh
npm install local-neural-translator
```

Архив для установки без реестра npm [local-neural-translator-0.3.0-alpha.6.tgz](https://github.com/Keshkov/local-neural-translator/releases/download/v0.3.0-alpha.6/local-neural-translator-0.3.0-alpha.6.tgz)

```mjs
import { translate, route, languages } from "local-neural-translator";

console.log(languages);
console.log(route("fr", "ja")); // ["fr_en", "en_ja"]
console.log(await translate("Bonjour.", { from: "fr", to: "ja" }));
```

Сохраните пример как `demo.mjs` и запустите `node demo.mjs`. В Node.js перевод выполняется на вашем компьютере или сервере. Обе стадии запускаются автоматически. Без `from` библиотека определяет язык сама. Для коротких фраз лучше указать его явно. Архивы моделей скачиваются с GitHub по мере необходимости и проверяются по SHA-256. В памяти остаётся последняя модель. Для локальных файлов используйте `createTranslator({ read })`, где `read(file)` возвращает `Uint8Array` или Promise с байтами. Типы TypeScript входят в пакет.

### Настройка лимитов

Telegram Serverless использует фиксированный `telegramPreset`. Для совместимости те же значения действуют по умолчанию в `createTranslator` и `createLocalTranslator`. Каждый параметр можно переопределить положительным целым числом при создании переводчика. Пример для Node.js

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

Каждый этап перевода проверяет длину в единицах UTF-16, число входных токенов с EOS и число шагов декодирования. Длинный текст автоматически не разбивается. Две модели в памяти позволяют повторно использовать оба направления маршрута через английский. При заполнении кеша удаляется модель, к которой дольше всего не обращались. Увеличение лимитов может повысить расход памяти и время ответа.

Для REST задайте переменные окружения до запуска сервера. Лимит JSON в байтах равен `max(4096, 6 × maxChars + 1024)`. Для Compose задайте эти переменные в файле `.env`.

**Telegram Serverless.** После [подключения проекта](#start) выполните из папки с `tgcloud.jsonc` один из режимов. Пример для отдельной тестовой задачи.

```sh
npx local-neural-translator init task --dry-run
npx local-neural-translator init task
npx --yes @tgcloud/cli@0.3.0 run tasks/translate "{text:'Good morning!',from:'en',to:'ja'}"
```

Для нового бота с командой `/tr` выберите режим `bot`. Если уже есть `tgcloud/handlers/message.js`, используйте `init lib` и [добавьте команду вручную](#bot).

```sh
npx local-neural-translator init bot
```

| init | Создаёт внутри `tgcloud/` |
| --- | --- |
| `task` | `tasks/translate.js` |
| `lib` | `lib/translator.js` |
| `bot` | `lib/translator.js` + `handlers/message.js` (`/tr`) + `handlers/callback_query.js` |
| `endpoint` | `lib/translator.js` + `endpoints/translate.js` |

Установщик только копирует файлы. Существующие файлы он не заменяет. Если обработчик уже есть, выберите `lib` и объедините код вручную по [примеру бота](#bot). Для Mini App добавьте [клиент](#app) и настройте права и квоты. Пропустите повторное копирование тех же файлов из ZIP. Перед публикацией проверьте `npx --yes @tgcloud/cli@0.3.0 status`.

<a id="start"></a>
## 1. Подготовьте тестового бота

1. Установите [Node.js](https://nodejs.org/) с npm. Для этой инструкции использовался Node.js 22. Перезапустите PowerShell и проверьте команды.

```powershell
node --version
npm --version
```

2. Откройте [@BotFather](https://t.me/BotFather), отправьте `/newbot`, задайте имя и уникальный username. Для теста используйте отдельного бота. Если бот уже обслуживается другим сервером, смена webhook может прервать получение обновлений.
3. Откройте своего бота в BotFather → **Serverless** и включите функцию. Затем откройте **CLI Access → Access token**. Это отдельный ключ для командной строки. Обычный токен Bot API здесь не подходит.
4. Создайте новый каталог. Команду ниже выполните один раз. В следующих разделах оставайтесь внутри `translator-demo`, где лежит `tgcloud.jsonc`.

```powershell
Set-Location $HOME
New-Item -ItemType Directory -Name translator-demo -ErrorAction Stop
Set-Location translator-demo
npx --yes @tgcloud/cli@0.3.0 init --no-git
npx --yes @tgcloud/cli@0.3.0 login
npx --yes @tgcloud/cli@0.3.0 status
```

Вставьте CLI-токен только в скрытое поле команды login. Убедитесь, что CLI показал ожидаемое приложение. Не присылайте токен в чат, не добавляйте его в исходный код или ZIP. Локальная папка `.tgcloud` содержит данные доступа.

Если проект уже есть, пропустите создание каталога и init. Войдите в корень **полной локальной копии** проекта. Если уже подключили нужного бота, повторный login не нужен. Сначала прочитайте [раздел 6](#existing).

<a id="files"></a>
## 2. Скачайте и распакуйте комплект

**Через Проводник.** Скачайте ZIP по ссылке в начале инструкции. Включите показ расширений файлов. Выберите «Извлечь всё». Откройте папку, где рядом лежат `tgcloud`, `site` и `START.ru.md`. Оставьте её отдельно от проекта. Для каждого сценария копируйте только указанные файлы. Не вкладывайте папку `tgcloud` в другую `tgcloud`.

**Через PowerShell.** Этот блок скачивает архив, проверяет его и распаковывает в новую временную папку. Все следующие команды копирования используют переменную `$kit` из этой же сессии.

```powershell
$release = 'https://github.com/Keshkov/local-neural-translator/releases/download/v0.3.0-alpha.6'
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

Если распаковали вручную, введите в PowerShell `$kit = Read-Host 'Путь к распакованной папке'` и вставьте полный путь без кавычек. После закрытия окна переменная исчезнет. Можно снова задать её тем же способом.

| Из ZIP | Куда в проекте | Для чего |
| --- | --- | --- |
| `tgcloud/tasks/translate.js` | `tgcloud/tasks/translate.js` | Самостоятельная проверка, библиотека уже внутри |
| `tgcloud/lib/translator.js` | `tgcloud/lib/translator.js` | Общая библиотека для бота и Mini App |
| `tgcloud/handlers/message.js` | `tgcloud/handlers/message.js` | Команды /tr и /ru |
| `tgcloud/handlers/callback_query.js` | `tgcloud/handlers/callback_query.js` | Второй этап перевода по нажатию |
| `tgcloud/endpoints/translate.js` | `tgcloud/endpoints/translate.js` | Серверная функция Mini App |
| `site/index.html`, `site/mini-app.js` | `site/` | Готовая страница для нового тестового проекта |

Файлы **translate.js** в tasks и endpoints имеют разные назначения. При скачивании отдельных файлов из Releases берите собранный **translator.js**. Одноимённый исходник из корня репозитория импортирует другие модули и отдельно не работает. Для готового комплекта установка зависимостей библиотеки и сборка не нужны.

<a id="test"></a>
## 3. Первый перевод без публикации

Скопируйте только файл задачи. При совпадении имён остановитесь и проверьте существующий файл.

```powershell
if (Test-Path 'tgcloud/tasks/translate.js') { throw 'Task already exists' }
Copy-Item "$kit/tgcloud/tasks/translate.js" 'tgcloud/tasks/translate.js' -ErrorAction Stop
npx --yes @tgcloud/cli@0.3.0 run tasks/translate "{text:'Good morning!',from:'en',to:'ja'}"
```

В поле `translation` ожидайте **おはようございます!**. Команда выполняет локальную задачу на сервере Telegram без публикации проекта и отправки сообщений. Команда и результат видны в терминале. Используйте вымышленные фразы.

Для перевода в два этапа попробуйте `"{text:'Bonjour.',from:'fr',to:'ja'}"`. Если есть поле `next`, первый результат — английский текст. Для второй задачи подставьте его в `text`, а значения `from` и `to` возьмите из `next`. Пример Mini App делает это автоматически. Публиковать задачу для работы команды или Mini App не требуется.

<a id="bot"></a>
## 4. Личный чат с ботом и команда /tr

Команда принимает два кода и текст. Введите команду обычным сообщением в личном чате.

| Команда | Результат |
| --- | --- |
| `/tr en es Good morning!` | ¡Buenos días! |
| `/tr ja en おはようございます。` | Good morning. |
| `/tr fr ja Bonjour.` | Нажмите **Translate to Japanese** под английским текстом. Бот вернёт японский перевод отдельным сообщением |

Для нового тестового проекта установите библиотеку. Прочитайте содержимое обработчика. Если там только стартовый эхо-ответ, сохраните его копию. При наличии своей логики перейдите в [раздел 6](#existing).

```powershell
if (Test-Path 'tgcloud/lib/translator.js') { throw 'Library already exists' }
Copy-Item "$kit/tgcloud/lib/translator.js" 'tgcloud/lib/translator.js' -ErrorAction Stop
Get-Content 'tgcloud/handlers/message.js'
```

```powershell
if (Test-Path 'message.before-translation.js') { throw 'Backup already exists' }
Copy-Item 'tgcloud/handlers/message.js' 'message.before-translation.js' -ErrorAction Stop
```

Чтобы собрать ZIP из исходников, выполните команды `npm ci`, `npm run build`, `node tools/starter.js`. Распакуйте `dist/translator-starter.zip` и укажите эту папку в `$kit`.

Для кнопки выберите режим callback-запросов **Default** в настройках бота. Telegram передаёт объект `CallbackQuery` в `handlers/callback_query.js`. Обработчик подтверждает нажатие и берёт английский текст из сообщения с кнопкой. Если сообщение недоступно, снова отправьте исходную команду. [Режимы callback-запросов в TDLib](https://github.com/tdlib/td/blob/61f2c63ee8aa0020f00d1d937b3eefb47a466767/td/generate/scheme/td_api.tl#L895-L905).

Если в проекте уже есть обработчик callback-запросов, после проверки прав направляйте в новый обработчик только запросы с префиксом `tr:`. Сохраните остальные кнопки бота.

```powershell
if (Test-Path 'tgcloud/handlers/callback_query.js') { throw 'Merge the existing callback handler first' }
Copy-Item "$kit/tgcloud/handlers/callback_query.js" 'tgcloud/handlers/callback_query.js' -ErrorAction Stop
Copy-Item "$kit/tgcloud/handlers/message.js" 'tgcloud/handlers/message.js' -ErrorAction Stop
```

Проверьте изменения и выбранного бота.

```powershell
npx --yes @tgcloud/cli@0.3.0 status
npx --yes @tgcloud/cli@0.3.0 diff
```

**Следующая команда публикует код.** Указывайте пути явно. Полный push из неполной копии проекта может удалить облачные модули, которые отсутствуют локально.

```powershell
npx --yes @tgcloud/cli@0.3.0 push tgcloud/lib/translator.js tgcloud/handlers/message.js tgcloud/handlers/callback_query.js
npx --yes @tgcloud/cli@0.3.0 webhook
```

Если webhook показывает **Out of sync** и обновления должны поступать в Serverless, выполните `npx --yes @tgcloud/cli@0.3.0 webhook sync`. Команда переключает доставку обновлений на Serverless. При статусе **In sync** ничего менять не нужно. Проверьте /tr в личном чате. Этот пример игнорирует /start и сообщения из групп.

<a id="app"></a>
## 5. Mini App с готовой страницей

Для этого сценария не нужен обработчик сообщений из раздела 4. Понадобятся библиотека, endpoint и два файла сайта. Пример предназначен для **нового тестового приложения без своего сайта**.

```powershell
if (!(Test-Path 'tgcloud/lib/translator.js')) {
  Copy-Item "$kit/tgcloud/lib/translator.js" 'tgcloud/lib/translator.js' -ErrorAction Stop
}
if ((Get-FileHash 'tgcloud/lib/translator.js').Hash -ne (Get-FileHash "$kit/tgcloud/lib/translator.js").Hash) { throw 'Check library version' }
if ((Test-Path 'tgcloud/endpoints/translate.js') -or (Test-Path 'site')) { throw 'Check existing endpoint and site' }
Copy-Item "$kit/tgcloud/endpoints/translate.js" 'tgcloud/endpoints/translate.js' -ErrorAction Stop
Copy-Item "$kit/site" 'site' -Recurse -ErrorAction Stop
```

Откройте `tgcloud.jsonc` рядом с папкой `tgcloud`. В пустом проекте CLI 0.3.0 конфигурация содержит только комментарии. Задайте следующий объект. Если есть другие параметры, добавьте только поле `static`, соблюдая запятые. Сохраните имеющиеся настройки и расписания.

```json
{
  "static": {
    "source": "site"
  }
}
```

Итоговая структура для Mini App выглядит так. Служебные файлы и необязательные модули пропущены.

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

Папка `site` публикуется целиком. В неё нельзя складывать ключи, настройки доступа и серверные файлы. Готовая страница использует обычный HTML и JS. Сборка Vite не нужна. Команда ниже отправляет сайт и два модуля.

```powershell
npx --yes @tgcloud/cli@0.3.0 status
npx --yes @tgcloud/cli@0.3.0 push tgcloud/lib/translator.js tgcloud/endpoints/translate.js site/
```

1. Скопируйте HTTPS-адрес, который напечатал CLI. Он выглядит как `https://app<номер>.tgcloud.ai/`. Используйте свой фактический адрес.
2. В [@BotFather](https://t.me/BotFather) откройте настройки этого бота и задайте адрес для Mini App или кнопки меню. Для кнопки можно открыть команду `/setmenubutton`, выбрать бота, указать URL и название по подсказкам.
3. Откройте страницу через кнопку в Telegram. Выберите английский и испанский, нажмите **Перевести**. Затем выберите французский и японский и введите «Bonjour.». Проверьте, что второй вызов вернул японский текст.
4. Если открыть HTML как файл или в обычном браузере, у страницы нет подтверждённого контекста Telegram. Для проверки перевода вне Mini App используйте задачу из раздела 3.

В этом примере любой пользователь, открывший Mini App, может вызвать перевод. До публичного запуска добавьте свои правила доступа и ограничение частоты на сервере. Используйте `ctx.initData.user` из проверенного контекста. Не доверяйте ID из тела запроса.

<a id="existing"></a>
## 6. Если у вас уже есть проект

Сохраните изменения в системе контроля версий. Из корня проекта выполните `npx --yes @tgcloud/cli@0.3.0 fetch`, затем `status` и `diff` с тем же префиксом. Сверьте локальные и облачные файлы. Если они расходятся, сначала разберите различия. Не применяйте reset, pull или принудительную публикацию вслепую.

**Существующий бот.** Скопируйте `tgcloud/lib/translator.js` и добавьте `tgcloud/handlers/callback_query.js`. Если уже есть callback-обработчик, объедините ветку `tr:` с его логикой после проверки прав. Если имя занято, сохраните новую библиотеку под другим именем и исправьте импорты. Чтобы оставить старый обработчик, сохраните обработчик сообщений из стартового ZIP в проекте под именем `tgcloud/lib/translateCommand.js`. В этом файле замените путь импорта `../lib/translator.js` на `./translator.js`. Вверху существующего обработчика добавьте импорт.

```js
import translateCommand from "../lib/translateCommand.js";
```

Внутри существующей функции обработчика после проверки прав и до общего ответа вставьте условие. Здесь `message` — первый аргумент обработчика. Если у вас другое имя, замените его в фрагменте.

```js
if (message.chat?.type === "private" && /^\/tr(?:\s|$)/.test(message.text ?? "")) {
  return translateCommand(message);
}
```

Проверьте, что команда не занята и обработчик не отправит второй ответ. Для публикации после проверки используйте точные пути.

```powershell
npx --yes @tgcloud/cli@0.3.0 push tgcloud/lib/translator.js tgcloud/lib/translateCommand.js tgcloud/handlers/message.js tgcloud/handlers/callback_query.js
```

**Существующая Mini App.** Сохраните свою конфигурацию `static` и свою страницу. Установите библиотеку и endpoint как в разделе 5. Скопируйте только `site/mini-app.js` в папку клиентских исходников рядом с тем модулем, который вызывает перевод. Если имя endpoint изменилось, обновите первый аргумент `Serverless.call`. Подключите [официальный скрипт Telegram](https://core.telegram.org/bots/webapps#initializing-mini-apps) один раз в head перед скриптами приложения.

```html
<script src="https://telegram.org/js/telegram-web-app.js?65"></script>
```

Пример клиентского кода для вывода в элемент с идентификатором `translation`.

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

Пересоберите фронтенд штатной командой проекта. Например, для проекта с `npm run build` и `static.source`, равным `dist`, команды будут такими.

```powershell
npm run build
npx --yes @tgcloud/cli@0.3.0 push tgcloud/lib/translator.js tgcloud/endpoints/translate.js dist/
```

Перед публикацией убедитесь, что в каталоге сборки нет посторонних изменений. CLI отправляет готовые статические файлы и сам не запускает сборку.

<a id="settings"></a>
## 7. Языки, модели и ограничения

| Параметр | Как использовать |
| --- | --- |
| `text` | Строка до 256 единиц UTF-16. Некоторые эмодзи занимают несколько единиц. На каждом этапе допускается до 48 входных токенов, включая конец строки, и 64 шагов генерации |
| `from` | Код исходного языка или `auto`. Для коротких и смешанных фраз лучше указать точно |
| `to` | Код результата, например `en`, `ru`, `de`, `fr`, `es`, `ja`, `ko`, `zh-Hans` или `zh-Hant`. Регистр важен. В тестовой задаче по умолчанию выбран `ru` |
| `translate(text, {from, to})` | Возвращает строку. В Telegram используйте для прямых направлений с английским |
| `translateStep({text, from, to})` | Возвращает объект с `translation` и при необходимости `next`. Используйте для одного серверного этапа |
| `translateMessage(text, {from, to})` | Клиентская функция из `mini-app.js`. Сама выполняет один или два вызова и возвращает итоговую строку |
| `detect(text)` и `route(from, to)` | Функции библиотеки для определения языка и проверки маршрута |

**Пример маршрута.** Для `fr → ja` сервер сначала возвращает английский перевод и поле `next` со значением `{"from":"en","to":"ja"}`. Затем клиент передаёт английскую строку на сервер и получает японский результат. Промежуточный текст проходит через Mini App пользователя. В одном вызове Telegram двум моделям может не хватить процессорного времени. Для одинаковых языков возвращается исходный текст.

**Что скачивать.** В обычной установке достаточно файлов ZIP. Папку моделей на телефон, в `site` или в `tgcloud` копировать не нужно. Ключи платных API, отдельный сервер, изменения базы и расписания не требуются. Код запрашивает [модели](https://github.com/Keshkov/local-neural-translator/blob/main/CATALOG.md) у GitHub Releases. GitHub видит запрос файла, направление и время. Текст перевода обрабатывается в Telegram и не включается в URL модели. В одном экземпляре переводчика кешируется последняя модель. При новом запуске файлы могут загружаться заново.

По умолчанию включены 114 прямых направлений с английским и 57 другими языковыми кодами. Направления с японским, корейским и двумя вариантами китайского используют [модули](https://github.com/Keshkov/local-neural-translator/releases/tag/firefox-modules-001). Для одних иероглифов автоматический режим может выбрать упрощённый китайский. Укажите `zh-Hant` явно для традиционного письма. Короткая латиница может распознаться как английский, кириллица — как русский. Проверяйте смысл, числа и имена по оригиналу.

<a id="models"></a>
## Модели и языки

**Как читать таблицу.** Английский (`en`) — общий язык прямых моделей. В каждой ячейке указаны **версия Mozilla · загрузка в МБ** без кеша. Для перевода с французского на японский возьмите правую ячейку строки `fr` и левую строки `ja`. Это два вызова, суммарно около 75,83 МБ на сервере.

- **×3** — сумма трёх [несжатых модулей](https://github.com/Keshkov/local-neural-translator/releases/tag/firefox-modules-001). Каждый меньше 25 МБ. Остальные направления используют один gzip-архив.
- **α** — экспериментальная модель, которую нужно включать отдельно. **—** — модели в этом направлении нет.
- [Каталог со ссылками на скачивание](CATALOG.md) содержит 377 комплектов версий из двух коллекций Mozilla. В них 194 уникальных набора исходных компонентов. Большие архивы каталога не нужно вручную копировать в Telegram.

| Язык | Код | С английского | На английский |
| --- | --- | --- | --- |
| африкаанс | `af` | 3.0 · 25,63 | 3.0 · 26,01 |
| арабский | `ar` | 3.0 · 24,91 | 3.0 · 25,90 |
| азербайджанский | `az` | 3.1 · 25,12 | 3.1 · 25,74 |
| белорусский | `be` | 3.0 · 24,63 | 3.1 · 25,27 |
| болгарский | `bg` | 3.0 · 25,41 | 3.0 · 25,01 |
| бенгальский | `bn` | 3.0 · 14,86 | 3.0 · 15,36 |
| боснийский | `bs` | 3.0 · 25,02 | 3.0 · 25,94 |
| каталанский | `ca` | 3.0 · 25,67 | 3.0 · 25,45 |
| чешский | `cs` | 3.0 · 25,49 | 3.0 · 25,73 |
| датский | `da` | 3.0 · 14,70 | 3.0 · 15,09 |
| немецкий | `de` | 3.0 · 25,72 | 3.0 · 25,44 |
| греческий | `el` | 3.0 · 14,58 | 3.0 · 14,96 |
| испанский | `es` | 3.0 · 25,37 | 3.0 · 26,24 |
| эстонский | `et` | 3.0 · 25,23 | 3.0 · 25,52 |
| баскский | `eu` | 3.0 · 25,11 | 3.1 · 25,54 |
| персидский | `fa` | 3.0 · 15,20 | 3.0 · 15,42 |
| финский | `fi` | 3.0 · 24,87 | 3.0 · 25,93 |
| французский | `fr` | 3.0 · 25,75 | 3.0 · 26,23 |
| галисийский | `gl` | 3.1 · 25,44 | 3.1 · 25,65 |
| гуджарати | `gu` | 3.0 · 14,62 | 3.0 · 15,38 |
| иврит | `he` | 3.0 · 14,96 | 3.0 · 15,64 |
| хинди | `hi` | 3.0 · 14,85 | 3.0 · 15,50 |
| хорватский | `hr` | 3.1 · 24,88 | 3.1 · 25,94 |
| венгерский | `hu` | 3.1 · 25,10 | 3.1 · 25,43 |
| индонезийский | `id` | 3.0 · 14,61 | 3.0 · 15,21 |
| исландский | `is` | 3.0 · 24,97 | 3.0 · 25,65 |
| итальянский | `it` | 3.0 · 26,51 | 3.0 · 26,23 |
| японский | `ja` | 3.0 · 49,60 ×3 | 3.1 · 54,77 ×3 |
| каннада | `kn` | 3.0 · 14,87 | 3.0 · 15,65 |
| корейский | `ko` | 3.1 · 51,91 ×3 | 3.1 · 54,01 ×3 |
| литовский | `lt` | 3.0 · 25,03 | 3.0 · 15,28 |
| латышский | `lv` | 3.0 · 25,86 | 3.0 · 15,22 |
| малаялам | `ml` | 3.0 · 14,30 | 3.0 · 15,54 |
| маратхи | `mr` | 3.0 · 24,73 | 3.0 · 25,05 |
| малайский | `ms` | 3.0 · 15,49 | 3.0 · 15,08 |
| мальтийский | `mt` | — | 1.0a1 · 15,55 α |
| норвежский букмол | `nb` | 3.0 · 15,32 | 3.0 · 15,91 |
| нидерландский | `nl` | 3.0 · 25,95 | 3.0 · 25,67 |
| нюнорск | `nn` | — | 3.0a1 · 11,47 α |
| польский | `pl` | 3.0 · 24,86 | 3.0 · 25,53 |
| португальский | `pt` | 3.0 · 25,86 | 3.0 · 25,60 |
| румынский | `ro` | 3.0 · 14,45 | 3.0 · 15,27 |
| русский | `ru` | 2.1 · 23,05 | 2.1 · 24,76 |
| словацкий | `sk` | 3.0 · 25,01 | 3.0 · 15,57 |
| словенский | `sl` | 3.0 · 24,80 | 3.0 · 26,26 |
| албанский | `sq` | 3.0 · 15,37 | 3.0 · 15,17 |
| сербский | `sr` | 3.0 · 24,73 | 3.1 · 25,94 |
| шведский | `sv` | 3.0 · 15,09 | 3.0 · 15,41 |
| тамильский | `ta` | 3.1 · 25,08 | 3.0 · 26,38 |
| телугу | `te` | 3.0 · 14,47 | 3.0 · 15,86 |
| тайский | `th` | 3.0 · 25,03 | 3.0 · 25,66 |
| филиппинский | `tl` | 3.0 · 25,31 | 3.0 · 26,06 |
| турецкий | `tr` | 3.0 · 15,10 | 3.0 · 15,24 |
| уйгурский | `ug` | 3.1 · 25,64 | 3.1 · 25,66 |
| украинский | `uk` | 3.0 · 24,86 | 3.0 · 14,88 |
| урду | `ur` | 3.0 · 24,59 | 3.1 · 25,12 |
| вьетнамский | `vi` | 3.0 · 26,88 | 3.0 · 15,18 |
| китайский, упрощенное письмо | `zh-Hans` | 3.0 · 51,93 ×3 | 3.1 · 54,56 ×3 |
| китайский, традиционное письмо | `zh-Hant` | 3.0 · 49,46 ×3 | 3.0 · 51,82 ×3 |

**Как библиотека выбирает файлы.** Версии зафиксированы в [routes.js](src/routes.js) и [manifest.js](src/manifest.js). Для первоначальной пары оставлена версия 2.1, для остальных выбрана самая новая стабильная из зафиксированного каталога или, если её нет, альфа. Переводчик сверяет SHA-256 каждого файла. Если проверка не прошла, загрузка прекращается. Для восьми крупных направлений сервер читает словарь и два блока весов. Так не приходится распаковывать большую модель при каждом вызове. [Лимит Telegram](https://core.telegram.org/bots/serverless#http-requests) составляет 30 МБ на один ответ.

<a id="build"></a>
## Сборка и проверка

Для изменения библиотеки клонируйте исходники в отдельную папку вне проекта бота.

```powershell
git clone --branch v0.3.0-alpha.6 https://github.com/Keshkov/local-neural-translator.git translator-source
Set-Location translator-source
npm ci
npm test
npm run build
```

Команда сборки создаёт `dist/translator.js` и `dist/translate.js`. Скопируйте нужные файлы в проект бота по таблице из раздела 2. Вернитесь в каталог бота перед запуском CLI.

**Дополнительные модели.** Для `mt → en` и `nn → en` в корневом файле `translator.js` измените оба вызова на `createTranslator({ fetch, allowAlpha: true })` и `route(from, to, { allowAlpha: true })`. Добавьте эти коды только в список исходных языков своей формы. Повторите сборку. Для нового языка вне каталога нужно проверить архитектуру, токенизацию и словари. Простого изменения списка в HTML недостаточно.

**Проверка моделей.** Без локальных весов часть тестов пропускается. Для проверки одного направления скачайте его архив из каталога в папку `assets/` с исходным именем файла. Проверьте версию в таблице выше. Для модульных направлений положите файлы `.bin` в `assets/modules/`. Подробности и исключения для имён файлов есть в [MODELS.md](MODELS.md).

- `node tools/smoke.js --local` проверяет имеющиеся локальные архивы. Для восьми крупных направлений ему нужны все 24 модуля.
- `node tools/smoke.js` скачивает все выбранные модели. Это несколько гигабайт трафика.
- [Проверка 116 направлений](https://github.com/Keshkov/local-neural-translator/actions/runs/52549746942) в Node.js показала, что каждое вернуло непустой текст на тестовом приветствии. Встречались повторы и фразы без перевода. Качество всех языков не оценивалось.
- В Telegram Serverless восемь модульных направлений на отдельных коротких приветствиях заняли примерно 2,9–4,4 секунды за этап. Под нагрузкой и на физических устройствах эти показатели не проверялись.

<a id="repo"></a>
## Что находится в репозитории

| Файлы | Назначение |
| --- | --- |
| [examples/](examples/) | Обработчик личного чата, [endpoint](examples/endpoint.js), [клиент](examples/mini-app.js) и [страница](examples/index.html) |
| [src/index.js](src/index.js), [src/detect.js](src/detect.js) | Выбор маршрута, кеш, загрузка и определение языка |
| [src/reader.js](src/reader.js), [src/engine.js](src/engine.js) | Проверка весов, словари и вычисление перевода |
| [catalog.json](catalog.json), [downloads.json](downloads.json) | Источники Mozilla, адреса релизов, размеры и хеши |
| [tools/](tools/), [test/](test/) | Упаковка, распаковка, сборка и проверки |
| [LICENSE](LICENSE), [LICENSE.franc](LICENSE.franc) | Лицензия проекта MPL 2.0 и уведомление для franc. Лицензии встроенных зависимостей включены в сборки |

Проект независимый. При сообщении о проблеме через [Issues](https://github.com/Keshkov/local-neural-translator/issues) укажите версию, коды языков, вымышленную фразу и ошибку. Не публикуйте токены, личные сообщения и данные пользователей.

<a id="update"></a>
## 8. Обновление и откат

1. Сохраните текущие серверные и клиентские файлы в Git или в отдельной папке вне публикуемых каталогов. Не переносите туда `.tgcloud`. Запишите текущую версию.
2. Скачайте новый релиз, проверьте хеш, сравните примеры с вашим кодом. Обновите библиотеку. Если используете тестовую задачу, обновите и её, поскольку внутри отдельная копия библиотеки.
3. Проверьте `status`, `diff` и запуск задачи на тестовом боте. Опубликуйте только изменённые модули и при необходимости сборку сайта. Проверьте работу через Telegram. Если CLI сообщил о другой ревизии, выполните `fetch` и разберите различия.
4. Для отката восстановите предыдущие версии файлов и повторите точечную публикацию. В учебном сценарии из раздела 4 вернуть эхо-ответ можно командами ниже. Они заменяют только обработчик и оставляют библиотеку на месте.

```powershell
Copy-Item 'message.before-translation.js' 'tgcloud/handlers/message.js' -ErrorAction Stop
npx --yes @tgcloud/cli@0.3.0 push tgcloud/handlers/message.js
```

<a id="errors"></a>
## 9. Если что-то не работает

| Симптом | Что проверить |
| --- | --- |
| PowerShell блокирует npm.ps1 или npx.ps1 | Используйте `npm.cmd` и `npx.cmd` вместо `npm` и `npx` |
| CLI не находит проект или модуль | Проверьте текущий каталог, наличие `tgcloud.jsonc`, путь и расширение. Исключите `.js.txt` и двойной `tgcloud/tgcloud` |
| Ошибка входа | Проверьте Serverless в BotFather и CLI Access token. Если ключ раскрыт, отзовите его в BotFather и подключитесь заново |
| Invalid JSON5 | Сначала запустите `run tasks/translate '{}'`. Для своего текста используйте пример PowerShell из раздела 3 |
| Бот молчит | Проверьте личный чат, команду `/tr en es Hello`, опубликованный обработчик и `webhook`. Запуск задачи сам по себе ничего не пишет в бот |
| На странице нет перевода, 401 или Serverless недоступен | Откройте Mini App внутри актуального Telegram. Проверьте URL, SDK, имя endpoint, публикацию статики и наличие обоих JS-модулей |
| Возвращается английский вместо конечного языка | Обработайте `next` или используйте `translateMessage` |
| Unsupported direction или Specify source language | Задайте точные коды `from` и `to`, проверьте доступность направления |
| Model HTTP, Incomplete model или checksum mismatch | Проверьте доступность релиза, версию библиотеки и контрольные суммы. Не отключайте проверку SHA-256 |
| CPU timer exceeded, Memory limit exceeded или Output limit reached | Используйте короткие предложения и один этап на серверный вызов. Сохраняйте оригинал при ошибке. Даже для короткой фразы запуск не гарантирован |
| На странице старая версия | Проверьте `static.source`, пересоберите фронтенд, опубликуйте нужную папку и заново откройте Mini App |

[Официальная документация Telegram Serverless](https://core.telegram.org/bots/serverless) · [Telegram Mini Apps](https://core.telegram.org/bots/webapps) · [Версия библиотеки](https://github.com/Keshkov/local-neural-translator/releases/tag/v0.3.0-alpha.6)

### Разбиение текста

В обоих смешанных режимах сохраняются известные названия продуктов и списки криптовалют. Для английского перевода на русский добавлен небольшой словарь распознавания речи. Вне списков неоднозначные слова переводит модель.

Для длинного текста импортируйте `translationSegments` из корня пакета. Последовательно переводите `part.text`, добавляя исходный разделитель `part.gap`. Функция предпочитает границы абзацев и предложений, сохраняет пробелы и возвращает до 16 частей. Лимит токенов проверяет модель. При временной ошибке повторяйте тот же фрагмент. Для сохранённых переводов учитывайте права читателя, версию исходника, целевой язык и версию модели.
