import { createTranslator, I18n } from "@embra/i18n";

export { default as Trans } from "./Trans.astro";

export const createStaticI18n = ({ locales, fallback }) => {
  const fallbackT = createTranslator(locales[fallback]);
  const translators = { [fallback]: fallbackT };
  const instances = {};

  return {
    getI18n: (lang = fallback) => (instances[lang] ??= new I18n(lang, locales, { fallback })),
    getT: (lang = fallback) => (translators[lang] ??= createTranslator(locales[lang], fallbackT)),
  };
};
