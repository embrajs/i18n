import { flattenLocale } from "./flat-locales";
import type { Locale, LocaleFetcher, LocaleLang, TFunction, TFunctionArgs } from "./interface";
import { createTemplateMessageFn, type LocaleTemplateMessageFns } from "./template-message";

export interface TranslatorOptions {
  /** Fallback language within the same module if the target language doesn't have the requested key. */
  fallback?: LocaleLang;
  /** Parent translator (e.g. root shared dictionary) to fall back to when the current module misses a key. */
  parent?: TFunction;
}

/**
 * Create a non-reactive {@link TFunction} from an already-loaded locale object.
 *
 * @param locale Primary locale messages
 * @param fallback Optional fallback locale object or parent {@link TFunction}
 */
export const createTranslator = (locale: Locale, fallback?: Locale | TFunction): TFunction => {
  const flatLocale = flattenLocale(locale);
  const localeFns: LocaleTemplateMessageFns = {};
  const fallbackT = typeof fallback === "function" ? fallback : fallback && createTranslator(fallback);

  return (key: string, args?: TFunctionArgs): string => {
    let rawKey = key;
    if (args) {
      const modifier = args["@"];
      if (modifier != null) {
        const modifierKey = `${key}@${modifier}`;
        if (flatLocale[modifierKey] !== undefined) {
          rawKey = modifierKey;
        }
      }
      if (flatLocale[rawKey] !== undefined) {
        const fn = (localeFns[rawKey] ??= createTemplateMessageFn(flatLocale[rawKey]));
        if (fn) {
          return fn(args);
        }
      }
    }
    return flatLocale[rawKey] ?? (fallbackT ? fallbackT(key, args) : key);
  };
};

/**
 * Preload the specified language (and optional fallback language in parallel) and return a static {@link TFunction}.
 *
 * Lookup order: `lang` -> `options.fallback` -> `options.parent` -> `keyPath`.
 */
export const preloadTranslator = async (
  lang: LocaleLang,
  fetcher: LocaleFetcher,
  options?: TranslatorOptions,
): Promise<TFunction> => {
  const p = fetcher(lang);
  const fallback = options?.fallback;
  const fb = fallback && fallback !== lang && fetcher(fallback);
  const locale = await p;
  let parent = options?.parent;
  if (fb) {
    parent = createTranslator(await fb, parent);
  }
  return createTranslator(locale, parent);
};
