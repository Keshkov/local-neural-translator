# Mozilla Firefox translation models 2.1

[Mozilla](https://github.com/mozilla/translations) distributes the models under [MPL 2.0](LICENSE). This independent project provides an alternative container. Mozilla does not endorse this package.

[Original files and SHA-256 values](sources.json) come from [Mozilla Remote Settings](https://firefox.settings.services.mozilla.com/v1/buckets/main/collections/translations-models/records). Each gzip contains the original lexical shortlist, intgemm model and SentencePiece vocabulary concatenated in that order. No weights are retrained. After decompression, use the lex and model byte lengths in [the manifest](src/manifest.js) to recover each original file. The remaining bytes are the vocabulary.

Run `npm run pack:models` with Node.js 22 from the project root to verify or fetch the sources and regenerate the archives and manifest. Compression can vary by zlib version. Keep the published manifest when reading published artifacts.
