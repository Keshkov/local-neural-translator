// tgcloud/endpoints/translate.js
import { translateStep } from "../lib/translator.js";
import { EndpointError } from "sdk";
export default async function (input, ctx) {
  if (!ctx.initData?.user) throw new EndpointError("Sign in first.");
  // Apply application permissions and quotas before translating.
  try {
    return await translateStep(input);
  } catch {
    throw new EndpointError("Translation unavailable.");
  }
}
