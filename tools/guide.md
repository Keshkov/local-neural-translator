# Firefox translation models · 001

[GitHub release](https://github.com/Keshkov/tg-serverless-cloud-translator/releases/tag/firefox-models-001) · [Downloads and SHA-256](downloads.json) · [Source manifest](catalog.json) · [MPL 2.0](LICENSE)

## Русский

В таблице 116 направлений между английским и другими языками. Включены 307 комплектов без альфа-метки и 70 экспериментальных. По составу исходных файлов различаются 194 комплекта. В разных версиях Mozilla встречаются идентичные данные. Указаны размеры архивов в десятичных мегабайтах.

**Совместимость.** Выпущенная библиотека поддерживает EN ↔ RU версии 2.1 из [базового релиза](MODELS.md). Остальные архивы предназначены для разработки и проверки. Варианты моделей, размеры слоёв и словари могут различаться. Знак † стоит у {large} архивов размером более 30 000 000 байт. Для них нельзя рассчитывать на загрузку одним запросом в [Telegram Serverless](https://core.telegram.org/bots/serverless#http-requests). Меньший размер сам по себе не гарантирует совместимость.

Нажмите на версию нужного направления, сверьте SHA-256 с downloads.json. Из корня репозитория запустите команду ниже, заменив идентификатор и имя скачанного файла. Папка результата должна быть новой. Утилита проверит хеш каждого компонента перед записью.

```sh
node tools/unpack.js en_ru_2.1 en_ru_2.1.bin.gz extracted
```

## English

Choose a direction and version below. The two Mozilla Remote Settings collections contain 377 versioned entries across 60 language codes, with 194 distinct sets of decompressed source files. Alpha labels follow Mozilla version strings. Only the original EN ↔ RU 2.1 pair is enabled in the JavaScript runtime. A dagger marks archives over 30,000,000 bytes. Smaller archives still require architecture, tokenizer and runtime checks.

Verify the compressed file against downloads.json and run the command above with Node.js 22. The output directory must be new. Each gzip contains the lexical shortlist, model and shared vocabulary or separate source and target vocabularies, in that order. The extractor checks each component against the original SHA-256 or decompressed SHA-256 in catalog.json.

### Provenance

[Mozilla Translations](https://github.com/mozilla/translations) · [translations-models](https://firefox.settings.services.mozilla.com/v1/buckets/main/collections/translations-models/records) · [translations-models-v2](https://firefox.settings.services.mozilla.com/v1/buckets/main/collections/translations-models-v2/records)

Append a component's `path` to `https://firefox-settings-attachments.cdn.mozilla.net/` for the upstream URL. The first collection provides raw files. The second uses Zstandard. The mirror verifies upstream hashes, decompresses Zstandard where applicable, verifies raw hashes and repackages the original bytes with gzip. No model is retrained. The models are distributed under MPL 2.0.

| Direction | Release versions | Alpha versions |
| --- | --- | --- |
