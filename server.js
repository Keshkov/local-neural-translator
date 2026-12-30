import { validateMixed } from "./src/mixed.js";
import { createServer } from "node:http";
import { createLocalTranslator } from "./node.js";
import { route, detect, telegramPreset } from "./index.js";

export function api(translate, { maxChars = telegramPreset.maxChars } = {}) {
  // A JSON escape can occupy six bytes per UTF-16 unit.
  const bodyLimit = Math.max(4096, 6 * maxChars + 1024);
  let busy = false;
  const server = createServer(
    { requestTimeout: 15000, headersTimeout: 10000 },
    async (req, res) => {
      function send(status, data) {
        res.writeHead(status, {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          ...(status >= 400 ? { Connection: "close" } : {}),
        });
        res.end(JSON.stringify(data));
      }
      if (req.method === "GET" && req.url === "/health")
        return send(200, { ok: true });
      if (req.method !== "POST" || req.url !== "/translate")
        return send(404, { error: "Not found" });
      if (
        req.headers.origin ||
        req.headers["content-type"]?.split(";")[0].trim().toLowerCase() !==
          "application/json"
      )
        return send(415, { error: "Use server-side JSON requests" });
      if (Number(req.headers["content-length"]) > bodyLimit)
        return send(413, { error: "Body too large" });
      let input;
      try {
        let size = 0;
        const chunks = [];
        for await (const chunk of req.iterator({ destroyOnReturn: false })) {
          size += chunk.length;
          if (size > bodyLimit) return send(413, { error: "Body too large" });
          chunks.push(chunk);
        }
        input = JSON.parse(Buffer.concat(chunks).toString());
        const { text, to, mixed } = input;
        validateMixed(mixed);
        if (typeof text !== "string" || !text.trim() || text.length > maxChars)
          throw Error();
        const from =
          input.from === undefined || input.from === "auto"
            ? detect(text, { mixed })
            : input.from;
        route(from, to);
        input = { text, from, to, mixed };
      } catch {
        return send(400, { error: "Invalid text or language pair" });
      }
      if (busy) return send(503, { error: "Busy" });
      busy = true;
      try {
        const { text, from, to, mixed } = input;
        const translation = await translate(text, { from, to, mixed });
        send(200, { translation, from, to });
      } catch {
        send(503, {
          error: "Translation unavailable. Check installed models.",
        });
      } finally {
        busy = false;
      }
    },
  );
  server.maxConnections = 32;
  server.setTimeout(15000, (socket) => socket.destroy());
  return server;
}

export async function run([cmd, ...routes]) {
  const { MODEL_DIR, OFFLINE, PORT = "8080", HOST = "127.0.0.1" } = process.env;
  if (OFFLINE !== undefined && !["0", "1"].includes(OFFLINE))
    throw Error("Expected OFFLINE=0 or 1");
  const port = Number(PORT);
  if (cmd === "serve" && (!Number.isInteger(port) || port < 1 || port > 65535))
    throw Error("Invalid PORT");
  if (cmd === "models" && !routes.length)
    throw Error("Specify directions, e.g. models en:es fr:ja");
  const plans = routes.map((spec) => {
    const codes = spec.split(":");
    if (codes.length !== 2 || !route(...codes).length)
      throw Error("Invalid direction: " + spec);
    return codes;
  });
  const limits = {};
  if (cmd === "serve") {
    for (const key of Object.keys(telegramPreset)) {
      const variable =
        "TRANSLATOR_" + key.replace(/[A-Z]/g, "_$&").toUpperCase();
      if (process.env[variable] !== undefined)
        limits[key] = Number(process.env[variable]);
    }
  }
  const local = createLocalTranslator({
    directory: MODEL_DIR || undefined,
    ...limits,
    offline: OFFLINE === "1",
  });
  for (const [from, to] of plans) {
    await local.install(from, to);
    console.log("Ready", from, to);
  }
  if (cmd === "serve") {
    // Only preinstalled files may be accessed by an HTTP client.
    const { translate } = createLocalTranslator({
      directory: MODEL_DIR || undefined,
      ...limits,
      offline: true,
    });
    const server = api(translate, limits);
    server.on("error", (error) => {
      console.error("Cannot listen on", HOST, port, error.code);
      process.exitCode = 1;
    });
    server.listen(port, HOST, () => console.log("Listening", HOST, port));
  }
}
