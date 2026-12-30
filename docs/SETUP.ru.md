# Переводчик для Telegram Serverless · установка с нуля

Версия **0.3.0-alpha.5**. [Скачать ZIP с готовыми файлами](https://github.com/Keshkov/local-neural-translator/releases/download/v0.3.0-alpha.5/translator-starter.zip) · [SHA-256 архива](https://github.com/Keshkov/local-neural-translator/releases/download/v0.3.0-alpha.5/translator-starter.zip.sha256) · [English](https://github.com/Keshkov/local-neural-translator/blob/main/docs/SETUP.md)

Начните с тестовой задачи. Затем выберите нужный сценарий. Команды рассчитаны на Windows PowerShell. Если работаете на macOS или Linux, команды `node`, `npm` и `npx` те же. Копировать файлы можно вручную.

| Цель | Разделы |
| --- | --- |
| Увидеть первый перевод без публикации | [1](#start) → [2](#files) → [3](#test) |
| Отвечать в личном чате бота на команду /tr | [1](#start) → [2](#files) → [4](#bot) |
| Открывать страницу перевода внутри Telegram | [1](#start) → [2](#files) → [5](#app) |
| Добавить перевод в существующее приложение | [6](#existing) → [7](#settings) |
| Проверить обновление или разобраться с ошибкой | [8](#update) → [9](#errors) |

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
$release = 'https://github.com/Keshkov/local-neural-translator/releases/download/v0.3.0-alpha.5'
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
| `tgcloud/handlers/message.js` | `tgcloud/handlers/message.js` | Пример команды для нового тестового бота |
| `tgcloud/handlers/callback_query.js` | `tgcloud/handlers/callback_query.js` | Перевод по нажатию |
| `tgcloud/endpoints/translate.js` | `tgcloud/endpoints/translate.js` | Серверная функция Mini App |
| `site/index.html`, `site/mini-app.js` | `site/` | Готовая страница для нового тестового проекта |

Файлы **translate.js** в tasks и endpoints имеют разные назначения. При скачивании отдельных файлов из Releases берите собранный **translator.js**. Одноимённый исходник из корня репозитория импортирует другие модули и отдельно не работает. Для готового комплекта установка зависимостей библиотеки и сборка не нужны.

<a id="test"></a>
## 3. Первый перевод без публикации

Скопируйте только файл задачи. При совпадении имён остановитесь и проверьте существующий файл.

```powershell
if (Test-Path 'tgcloud/tasks/translate.js') { throw 'Task already exists' }
Copy-Item -LiteralPath "$kit/tgcloud/tasks/translate.js" -Destination 'tgcloud/tasks/translate.js' -ErrorAction Stop
npx --yes @tgcloud/cli@0.3.0 run tasks/translate '{}'
```

Ожидайте поле `translation` со значением «Доброе утро!». Это реальный запуск локального кода на сервере Telegram. Пример не публикует проект и не отправляет сообщение в чат. Для проверки используйте вымышленные фразы, CLI показывает аргументы в терминале.

Пример для японского языка. Внутренние одинарные кавычки — допустимый формат JSON5 для CLI. В PowerShell используйте именно обычные прямые кавычки.

```powershell
npx --yes @tgcloud/cli@0.3.0 run tasks/translate "{text:'Good morning!',from:'en',to:'ja'}"
```

Для перевода с русского на японский попробуйте `"{text:'Доброе утро!',from:'ru',to:'ja'}"`. Если есть поле `next`, первый результат — английский текст. Для второй задачи подставьте его в `text`, а значения `from` и `to` возьмите из `next`. Пример Mini App делает это автоматически. Публиковать задачу для работы команды или Mini App не требуется.

<a id="bot"></a>
## 4. Команда /tr в личном чате

Для проверки кнопки до следующего релиза соберите ZIP из этой ветки: `npm ci`, `npm run build`, `node tools/starter.js`. Распакуйте `dist/translator-starter.zip` и укажите эту папку в `$kit`.

Для кнопки выберите режим callback-запросов **Default** в настройках бота. Telegram передаёт объект `CallbackQuery` в `handlers/callback_query.js`. Обработчик подтверждает нажатие и берёт английский текст из сообщения с кнопкой. Если сообщение недоступно, снова отправьте исходную команду. [Режимы callback-запросов в TDLib](https://github.com/tdlib/td/blob/61f2c63ee8aa0020f00d1d937b3eefb47a466767/td/generate/scheme/td_api.tl#L895-L905).

Если в проекте уже есть обработчик callback-запросов, после проверки прав направляйте в новый обработчик только запросы с префиксом `tr:`. Сохраните остальные кнопки бота.

Для нового проекта скопируйте библиотеку и обработчик. CLI создаёт тестовый эхо-обработчик. Следующие команды сохранят его копию за пределами папки модулей. **Заменяйте только неизменённый тестовый обработчик.** Если уже есть своя логика, используйте [раздел 6](#existing).

```powershell
if (Test-Path 'tgcloud/lib/translator.js') { throw 'Library already exists' }
Copy-Item "$kit/tgcloud/lib/translator.js" 'tgcloud/lib/translator.js' -ErrorAction Stop
Get-Content 'tgcloud/handlers/message.js'
```

Убедитесь, что обработчик только повторяет входящий текст. Затем выполните следующий блок.

```powershell
if (Test-Path 'message.before-translation.js') { throw 'Backup already exists' }
Copy-Item 'tgcloud/handlers/message.js' 'message.before-translation.js' -ErrorAction Stop
if (Test-Path 'tgcloud/handlers/callback_query.js') { throw 'Merge the existing callback handler first' }
Copy-Item "$kit/tgcloud/handlers/callback_query.js" 'tgcloud/handlers/callback_query.js' -ErrorAction Stop
Copy-Item "$kit/tgcloud/handlers/message.js" 'tgcloud/handlers/message.js' -ErrorAction Stop
npx --yes @tgcloud/cli@0.3.0 status
npx --yes @tgcloud/cli@0.3.0 diff
```

Дальше начинается **публикация в выбранного бота**. Команда с явными путями отправляет три модуля. Не запускайте общий push из неполной копии проекта. Он может удалить облачные модули, которых нет в локальном каталоге.

```powershell
npx --yes @tgcloud/cli@0.3.0 push tgcloud/lib/translator.js tgcloud/handlers/message.js tgcloud/handlers/callback_query.js
npx --yes @tgcloud/cli@0.3.0 webhook
```

Если показано `Out of sync` и этот тестовый бот должен получать сообщения через Serverless, выполните `npx --yes @tgcloud/cli@0.3.0 webhook sync`. Это переключает доставку обновлений на Serverless. При статусе `In sync` ничего менять не нужно.

Отправьте `/tr en es Hello` для прямого перевода или `/tr fr ja Bonjour` для перевода через английский. Нажмите **Translate to Japanese** под английским текстом. Команда `/ru Good morning!` по-прежнему переводит с английского на русский.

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
3. Откройте страницу через кнопку в Telegram. Оставьте английский и русский, нажмите **Перевести**. Затем выберите русский и японский и введите «Доброе утро!». Ожидаемый результат второго теста — «おはようございます!».
4. Если открыть HTML как файл или в обычном браузере, у страницы нет подтверждённого контекста Telegram. Для проверки перевода вне Mini App используйте задачу из раздела 3.

В этом примере любой пользователь, открывший Mini App, может вызвать перевод. До публичного запуска добавьте свои правила доступа и ограничение частоты на сервере. Используйте `ctx.initData.user` из проверенного контекста. Не доверяйте ID из тела запроса.

<a id="existing"></a>
## 6. Если у вас уже есть проект

Сохраните изменения в системе контроля версий. Из корня проекта выполните `npx --yes @tgcloud/cli@0.3.0 fetch`, затем `status` и `diff` с тем же префиксом. Сверьте локальные и облачные файлы. Если они расходятся, сначала разберите различия. Не применяйте reset, pull или принудительную публикацию вслепую.

**Существующий бот.** Скопируйте `tgcloud/lib/translator.js` и добавьте `tgcloud/handlers/callback_query.js`. Если уже есть callback-обработчик, объедините ветку `tr:` с его логикой после проверки прав. Если имя занято, сохраните новую библиотеку под другим именем и исправьте импорты. Чтобы оставить старый обработчик, скопируйте пример `tgcloud/handlers/message.js` из ZIP в проект под именем `tgcloud/lib/translateCommand.js`. Относительный путь `../lib/translator.js` останется корректным. Вверху существующего обработчика добавьте импорт.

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
const original = "Доброе утро!";
output.textContent = original;
try {
  output.textContent = await translateMessage(original, { from: "ru", to: "ja" });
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

**Пример маршрута.** Для `ru → ja` сервер сначала возвращает `{"translation":"Good morning!","next":{"from":"en","to":"ja"}}`. Затем клиент передаёт английскую строку на сервер и получает японский результат. Промежуточный текст проходит через Mini App пользователя. В одном вызове Telegram двум моделям может не хватить процессорного времени. Для одинаковых языков возвращается исходный текст.

**Что скачивать.** В обычной установке достаточно файлов ZIP. Папку моделей на телефон, в `site` или в `tgcloud` копировать не нужно. Ключи платных API, отдельный сервер, изменения базы и расписания не требуются. Код запрашивает [модели](https://github.com/Keshkov/local-neural-translator/blob/main/CATALOG.md) у GitHub Releases. GitHub видит запрос файла, направление и время. Текст перевода обрабатывается в Telegram и не включается в URL модели. В одном экземпляре переводчика кешируется последняя модель. При новом запуске файлы могут загружаться заново.

По умолчанию включены 114 прямых направлений с английским и 57 другими языковыми кодами. Направления с японским, корейским и двумя вариантами китайского используют [модули](https://github.com/Keshkov/local-neural-translator/releases/tag/firefox-modules-001). Для одних иероглифов автоматический режим может выбрать упрощённый китайский. Укажите `zh-Hant` явно для традиционного письма. Короткая латиница может распознаться как английский, кириллица — как русский. Проверяйте смысл, числа и имена по оригиналу.

**Настройка из исходников для разработчиков.** Только если нужно изменить библиотеку, клонируйте [репозиторий](https://github.com/Keshkov/local-neural-translator) в отдельную папку, не внутрь папки бота.

```powershell
git clone --branch v0.3.0-alpha.5 https://github.com/Keshkov/local-neural-translator.git translator-source
Set-Location translator-source
npm ci
npm test
npm run build
```

Без локальных весов часть тестов будет пропущена. Для двух дополнительных экспериментальных направлений `mt → en` и `nn → en` в корневом файле `translator.js` задайте `createTranslator({ fetch, allowAlpha: true })` и `route(from, to, { allowAlpha: true })`. Обновите список входных языков своей формы, если нужны эти коды. Пересоберите и заново скопируйте файлы из **dist**. Обратных моделей для этих языков нет. Команды CLI Telegram выполняются в проекте бота, не в каталоге исходников. Для проверки локально см. [подготовку моделей](https://github.com/Keshkov/local-neural-translator/blob/main/MODELS.md).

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
| Бот молчит | Проверьте личный чат, команду `/tr`, опубликованный обработчик и `webhook`. Запуск задачи сам по себе ничего не пишет в бот |
| На странице нет перевода, 401 или Serverless недоступен | Откройте Mini App внутри актуального Telegram. Проверьте URL, SDK, имя endpoint, публикацию статики и наличие обоих JS-модулей |
| Возвращается английский вместо конечного языка | Обработайте `next` или используйте `translateMessage` |
| Unsupported direction или Specify source language | Задайте точные коды `from` и `to`, проверьте доступность направления |
| Model HTTP, Incomplete model или checksum mismatch | Проверьте доступность релиза, версию библиотеки и контрольные суммы. Не отключайте проверку SHA-256 |
| CPU timer exceeded, Memory limit exceeded или Output limit reached | Используйте короткие предложения и один этап на серверный вызов. Сохраняйте оригинал при ошибке. Даже для короткой фразы запуск не гарантирован |
| На странице старая версия | Проверьте `static.source`, пересоберите фронтенд, опубликуйте нужную папку и заново откройте Mini App |

[Официальная документация Telegram Serverless](https://core.telegram.org/bots/serverless) · [Telegram Mini Apps](https://core.telegram.org/bots/webapps) · [Версия библиотеки](https://github.com/Keshkov/local-neural-translator/releases/tag/v0.3.0-alpha.5)
