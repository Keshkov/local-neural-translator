FROM node:22-bookworm-slim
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
