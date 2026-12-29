FROM node:22-bookworm-slim
LABEL org.opencontainers.image.title="Local Neural Translator" \
      org.opencontainers.image.description="Local neural translation for Node.js, Docker and Telegram Serverless with an offline model cache and REST API" \
      org.opencontainers.image.licenses="MPL-2.0" \
      io.github.keshkov.keywords="telegram,telegram-serverless,tgcloud,telegram-bot,telegram-mini-apps,translation,translator,machine-translation,neural-machine-translation,language-detection,firefox-translations,multilingual,nodejs,typescript,offline-translation,rest-api,docker"
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund && mkdir /models && chown node:node /models
COPY src ./src
COPY index.js cli.js node.js server.js ./
ENV MODEL_DIR=/models HOST=0.0.0.0 PORT=8080
USER node
EXPOSE 8080
ENTRYPOINT ["node","cli.js"]
CMD ["serve"]
