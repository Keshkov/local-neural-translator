export function translationSegments(
  text: string,
): Array<{ text: string; gap: string }>;
export interface TranslationOptions {
  from?: string;
  mixed?: "smart" | "preserve";
  to: string;
}
export interface RouteOptions {
  allowAlpha?: boolean;
}
export type Translator = (
  text: string,
  options: TranslationOptions,
) => Promise<string>;
export interface TranslationLimits {
  maxChars: number;
  maxInputTokens: number;
  maxOutputTokens: number;
  maxCachedModels: number;
}
export const telegramPreset: Readonly<TranslationLimits>;
export interface TranslatorOptions
  extends RouteOptions,
    Partial<TranslationLimits> {
  fetch?: (url: string) => Promise<{
    ok: boolean;
    status: number;
    body:
      | AsyncIterable<Uint8Array | ArrayBuffer>
      | Iterable<Uint8Array | ArrayBuffer>
      | null;
  }>;
  read?: (file: string) => Uint8Array | Promise<Uint8Array>;
}
export const languages: readonly string[];
export function detect(
  text: string,
  options?: Pick<TranslationOptions, "mixed">,
): string;
export function route(
  from: string,
  to: string,
  options?: RouteOptions,
): string[];
export function createTranslator(options?: TranslatorOptions): Translator;
export const translate: Translator;
