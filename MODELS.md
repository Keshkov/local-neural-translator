# Mozilla Firefox translation models

[Mozilla](https://github.com/mozilla/translations) distributes the models under [MPL 2.0](LICENSE). This independent project provides an alternative container. Mozilla does not endorse this package.

## English and Russian 2.1

[Original files and SHA-256 values](sources.json) come from [Mozilla Remote Settings](https://firefox.settings.services.mozilla.com/v1/buckets/main/collections/translations-models/records). Each gzip contains the original lexical shortlist, intgemm model and SentencePiece vocabulary concatenated in that order. No weights are retrained. After decompression, use the lex and model byte lengths in [the manifest](src/manifest.js) to recover each original file. The remaining bytes are the vocabulary.

Run `npm run pack:models` with Node.js 22 from the project root to verify or fetch the sources and regenerate the archives and manifest. Compression can vary by zlib version. Keep the published manifest when reading published artifacts.

## Modular assets and language selection

[Catalog](CATALOG.md) · [Selected routes](src/routes.js) · [Module release](https://github.com/Keshkov/tg-serverless-cloud-translator/releases/tag/firefox-modules-001)

The generator prefers stable versions, then the most recent version for each direction. The two original directions retain 2.1 to preserve existing offline paths. The selected mt → en and nn → en models require explicit alpha opt-in. The generator does not switch models on a failed checksum.

Download the eight large input archives to assets/ using the names in src/routes.js where parts is present. Run `node tools/modules.js` from the repository root. This verifies the pinned archives and writes the binary modules under assets/modules/ and a new src/routes.js. Keep hashes and filenames in sync with the release.

Each .bin dictionary contains the lexical shortlist followed by the shared vocabulary or source then target vocabularies. For separate embeddings the first weight file includes the tensor table and decoder. The second begins with encoder_Wemb. For shared embeddings the first includes the table and embeddings. The second begins with decoder_ff_logit_out_b. Concatenating the weight files in manifest order restores the original weights. The runtime streams the data into its target buffers and checks every component. The earlier .gz variants remain available for comparison.

## Checks

- `npm test` exercises both archive readers and compares direct and modular inference where local files are present.
- `node tools/smoke.js --local` uses installed archives. `node tools/smoke.js` downloads every selected model from GitHub, including opt-in models. Allow several GB of traffic. This is a startup and inference test on greetings. Repeated words and unchanged output are possible.
- Short greetings on all eight modular routes ran in Telegram Serverless via tgcloud run in approximately 2.9–4.4 s per direction. These are individual samples. Client UI, long sentences and concurrent traffic were not benchmarked.
