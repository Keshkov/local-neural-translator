import type { Translator, TranslatorOptions } from "./index.js";
export function createLocalTranslator(
  options?: Omit<TranslatorOptions, "read"> & {
    directory?: string;
    offline?: boolean;
  },
): {
  install(from: string, to: string): Promise<string[]>;
  translate: Translator;
};
