import { fetch } from "sdk";
import { createTranslator } from "./src/index.js";
export const translate = createTranslator({ fetch });
