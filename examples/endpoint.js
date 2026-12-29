// tgcloud/endpoints/translate.js
import { translate } from "../lib/translator.js";
import { EndpointError } from "sdk";

export default async function (input, ctx) {
  if (!ctx.initData?.user) throw new EndpointError("Sign in first.");
  // Apply your application's authorization and rate limits here.
  try {
    return { translation: await translate(input.text, { from: input.from, to: input.to }) };
  } catch {
    throw new EndpointError("Translation unavailable.");
  }
}
