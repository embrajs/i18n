<div align="center">

<img width="128" src="https://raw.githubusercontent.com/embrajs/i18n/main/assets/logo.svg" alt="@embra/i18n">

# @embra/i18n

Lightweight reactive and static internationalization for JavaScript, React, and Astro.

[![Docs](https://img.shields.io/badge/Docs-read-%23fdf9f5)](https://embrajs.github.io/i18n)
[![Build Status](https://github.com/embrajs/i18n/actions/workflows/build.yml/badge.svg)](https://github.com/embrajs/i18n/actions/workflows/build.yml)
[![npm-version](https://img.shields.io/npm/v/@embra/i18n.svg)](https://www.npmjs.com/package/@embra/i18n)
[![Coverage Status](https://embrajs.github.io/i18n/coverage-badges/@embra/i18n.svg)](https://embrajs.github.io/i18n/coverage/)

</div>

## Features

- **Live or static translation**: Switch languages in place with fine-grained reactive updates, or run purely statically with zero reactive overhead in page-reload and SSR apps.
- **Plurals and variants without parser bloat**: Support nested JSON dictionaries, placeholders, plural forms, and context variants in under 1 KB, with no runtime grammar parser.
- **Modular async loading and cascading fallbacks**: Lazy-load locale chunks per feature and fall back automatically across languages and parent dictionaries.
- **Rich UI slots across Vanilla, React, and Astro**: Embed real DOM nodes or components inside translated sentences, preserving natural word order without unsafe HTML strings.
- **Editor and AI-agent ready**: Preview and manage translations inline with VS Code [i18n Ally](https://github.com/lokalise/i18n-ally), with a built-in Agent Skill and `llms.txt` for coding agents.

![export size](https://embrajs.github.io/i18n/assets/export-size.svg)

## Install

```sh
npm add @embra/i18n @embra/reactivity
```

| Entry Point         | Purpose                                                                                                   |
| ------------------- | --------------------------------------------------------------------------------------------------------- |
| `@embra/i18n`       | Reactive `I18n`, static `createTranslator` / `preloadTranslator`, `trans`, `detectLang`, and locale types |
| `@embra/i18n/react` | `I18nProvider`, `useTranslate`, `useLang`, `useI18n`, and React `<Trans>`                                 |
| `@embra/i18n/astro` | `createStaticI18n` and Astro `<Trans>` for static or server-rendered Astro pages                          |

### For AI Agents

- Install the Agent Skill:

  ```sh
  npx skills add embrajs/i18n
  ```

- Or use the plain-text reference [llms.txt](https://embrajs.github.io/i18n/llms.txt) (also bundled at `node_modules/@embra/i18n/llms.txt`).

## Usage

Create an `I18n` instance with static locales for runtime language switching:

```ts
import { I18n, type Locales } from "@embra/i18n";

const locales: Locales = {
  en: {
    stock: {
      fruit: "apple",
    },
  },
};

const i18n = new I18n("en", locales);
i18n.t("stock.fruit"); // "apple"

// Add another locale later
const zhCN = await import(`./locales/zh-CN.json`);
i18n.addLocale("zh-CN", zhCN);

// Or replace all loaded locales
const zhTW = await import(`./locales/zh-TW.json`);
i18n.locales$.set({ "zh-TW": zhTW });
```

Or preload dynamic locales before creating the `I18n` instance:

```ts
import { I18n } from "@embra/i18n";

const i18n = await I18n.preload("en", (lang) => import(`./locales/${lang}.json`), {
  fallback: "en",
});

await i18n.switchLang("zh-CN"); // Fetches `./locales/zh-CN.json` on demand
```

### Detect Language

`detectLang` matches browser or Node.js locales against [BCP 47 language tags and sub-tags](https://www.rfc-editor.org/rfc/rfc4647.html#section-3.4):

```ts
import { detectLang, I18n } from "@embra/i18n";

detectLang(); // e.g. "en-US"

const i18n = await I18n.preload(detectLang(["en", "zh-CN"]) || "zh-TW", (lang) => import(`./locales/${lang}.json`));
```

### Message Formatting

Placeholders are wrapped in double curly brackets:

```ts
import { I18n, type Locales } from "@embra/i18n";

const locales: Locales = {
  en: {
    stock: {
      fruit: "apple",
    },
    fav_fruit: "I love {{fruit}}",
  },
};

const i18n = new I18n("en", locales);
const fruit = i18n.t("stock.fruit"); // "apple"
i18n.t("fav_fruit", { fruit }); // "I love apple"
```

Unmatched placeholders remain intact so [`trans`](#trans-function) or [`<Trans>`](#trans-component) can fill them with rich nodes in a second step:

```ts
i18n.t("fav_fruit", {}); // "I love {{fruit}}"
```

Indexed placeholders also accept arrays:

```ts
import { I18n, type Locales } from "@embra/i18n";

const locales: Locales = {
  en: {
    fav_fruit: "I love {{0}} and {{1}}",
  },
};

const i18n = new I18n("en", locales);
i18n.t("fav_fruit", ["apple", "banana"]); // "I love apple and banana"
```

### Pluralization

Plural forms use [Modifier Matching](#modifier-matching) on the `@` argument:

```ts
import { I18n, type Locales } from "@embra/i18n";

const locales: Locales = {
  en: {
    apple: "{{@}} apples", // base fallback
    "apple@0": "No apple", // matches { "@": 0 } or { "@": "0" }
    "apple@1": "An apple", // matches { "@": 1 } or { "@": "1" }
  },
};

const i18n = new I18n("en", locales);
i18n.t("apple", { "@": 0 }); // "No apple"
i18n.t("apple", { "@": 1 }); // "An apple"
i18n.t("apple", { "@": 3 }); // "3 apples"
```

### Modifier Matching

Pass `"@"` in `args` to select a variant key before falling back to the base key:

```ts
i18n.t("a.b.c", { "@": "d" });
```

This looks up `"a.b.c@d"` first and falls back to `"a.b.c"` when not found. See [Pluralization](#pluralization) for numeric examples.

### Reactive I18n

`i18n.lang$`, `i18n.t$`, `i18n.locale$`, and `i18n.locales$` are [`@embra/reactivity`](https://github.com/embrajs/reactivity) observables:

```ts
i18n.lang$.subscribe(
  (lang) => {
    // Runs on subsequent language changes
    console.log(lang);
  },
  { immediate: false },
);

i18n.lang$.subscribe((lang) => {
  // Runs immediately and on every change
  console.log(lang);
});
```

Dispose short-lived `I18n` instances with `i18n.dispose()` when tearing them down.

### Namespace

`I18n` instances are lightweight and can be scoped per feature module:

```ts
import { I18n } from "@embra/i18n";

async function moduleLogin() {
  const i18n = await I18n.preload("en", (lang) => import(`./locales/login/${lang}.json`));
  console.log(i18n.t("password"));
}

async function moduleAbout() {
  const i18n = await I18n.preload("en", (lang) => import(`./locales/about/${lang}.json`));
  console.log(i18n.t("author"));
}
```

## Static Translator

For apps that switch languages by reloading the page (or render once on the server), `createTranslator` and `preloadTranslator` return a plain `TFunction` with zero reactive nodes. Bundlers tree-shake `I18n` and `@embra/reactivity` to 0 bytes when unused.

Create a translator synchronously from loaded locale objects:

```ts
import { createTranslator } from "@embra/i18n";

const t = createTranslator(
  { fruit: "苹果" },
  { fruit: "apple", title: "Store" }, // optional fallback locale
);

t("fruit"); // "苹果"
t("title"); // "Store"
```

Or preload the active language (and optional fallback language in parallel) asynchronously:

```ts
import { detectLang, preloadTranslator } from "@embra/i18n";

const lang = detectLang(["en", "zh-CN"]) || "en";

const t = await preloadTranslator(lang, (l) => import(`./locales/${l}.json`), {
  fallback: "en",
});

t("stock.fruit");
```

### Cascading Translators

Pass an outer `TFunction` via `options.parent` (or as the second argument of `createTranslator`) to chain feature modules onto a shared root dictionary. Keys resolve in order: `module[lang]` -> `module[fallback]` -> `parent` -> `keyPath`.

```ts
import { preloadTranslator } from "@embra/i18n";

const rootT = await preloadTranslator("zh-CN", (l) => import(`./locales/${l}.json`), {
  fallback: "en",
});

const loginT = await preloadTranslator("zh-CN", (l) => import(`./login/locales/${l}.json`), {
  fallback: "en",
  parent: rootT,
});

loginT("login"); // resolved from login module
loginT("confirm"); // falls back to rootT
```

## Hot Module Replacement

Update `i18n.locales$` inside [Vite HMR](https://vitejs.dev/guide/api-hmr.html) callbacks to hot-reload locale edits in place:

```ts
const i18n = await I18n.preload("en", (lang) => import(`./locales/${lang}.json`));

if (import.meta.hot) {
  import.meta.hot.accept(["./locales/en.json", "./locales/zh-CN.json"], ([en, zhCN]) => {
    i18n.locales$.set({
      ...i18n.locales,
      en: en?.default || i18n.locales.en,
      "zh-CN": zhCN?.default || i18n.locales["zh-CN"],
    });
  });
}
```

## Dynamic Import

With Vite [glob import](https://vitejs.dev/guide/features.html#glob-import), available locale files can be discovered automatically at build time without maintaining a hardcoded language list:

```ts
import { detectLang, I18n, type Locale, type LocaleLang } from "@embra/i18n";

export const i18nLoader = (): Promise<I18n> => {
  const localeModules = import.meta.glob<boolean, string, Locale>("./locales/*.json", { import: "default" });

  const localeLoaders = Object.keys(localeModules).reduce(
    (loaders, path) => {
      const langMatch = path.match(/\/([^/]+)\.json$/);
      if (langMatch && localeModules[path]) {
        loaders[langMatch[1]] = localeModules[path];
      }
      return loaders;
    },
    {} as Record<LocaleLang, () => Promise<Locale>>,
  );

  const langs = Object.keys(localeLoaders);

  return I18n.preload(detectLang(langs) || (localeLoaders.en ? "en" : langs[0]), (lang) => localeLoaders[lang]());
};
```

## Vanilla

- Subscribe to `i18n.t$` for live DOM updates on language switch, or call a [static `t()`](#static-translator) directly in page-reload apps.
- `trans` function to interleave DOM nodes (or custom values) into translation template messages.

```ts
import { I18n } from "@embra/i18n";

const i18n = new I18n("en", {
  en: { fruit: "apple" },
  zh: { fruit: "苹果" },
});

const el = document.createElement("div");
const unsubscribe = i18n.t$.subscribe((t) => {
  el.textContent = t("fruit");
});
```

### `trans` Function

`trans(message, slots)` splits `"{{slot}}"` placeholders into `Array<string | Exclude<T, undefined>>` and omits empty text slices so DOM builders do not create empty `Text` nodes:

```ts
import { createTranslator, trans } from "@embra/i18n";

const t = createTranslator({
  author: "CRIMX",
  fruit: "apple",
  eat: "{{name}} eats {{fruit}}.",
});

const name = Object.assign(document.createElement("strong"), {
  textContent: t("author"),
});
const fruit = Object.assign(document.createElement("i"), {
  textContent: t("fruit"),
});
fruit.style.color = "red";

const p = document.createElement("p");
p.append(...trans(t("eat"), { name, fruit }));
```

↓Outputs:

```html
<p><strong>CRIMX</strong> eats <i style="color: red;">apple</i>.</p>
```

Missing keys or `undefined` slot values preserve `"{{slot}}"` verbatim. Passing `null` (such as `{ badge: null }`) keeps `null` in the returned array so renderers that ignore `null` children can hide optional slots instead of rendering `"{{badge}}"`.

## React

- `<I18nProvider>` to provide `i18n` context for descendant components.
- `useTranslate` hook to subscribe and get the latest `i18n.t`.
- `useLang` hook to subscribe and get the latest `i18n.lang`.
- `useI18n` hook to get the nearest `i18n` instance.
- `<Trans>` component to insert React elements into translation template messages.

```tsx
import { I18n } from "@embra/i18n";
import { I18nProvider, useTranslate } from "@embra/i18n/react";

const i18n = new I18n("en", { en: { fruit: "apple" } });

const MyComponent = () => {
  const t = useTranslate();
  return <div>{t("fruit")}</div>;
};

const App = () => {
  return (
    <I18nProvider i18n={i18n}>
      <MyComponent />
    </I18nProvider>
  );
};
```

### Cascading I18nProvider

Nest multiple `<I18nProvider>` components to create cascading namespaces where missing inner keys fall back to outer providers:

```tsx
import { I18n } from "@embra/i18n";
import { I18nProvider, useTranslate } from "@embra/i18n/react";

const baseI18n = new I18n("en", { en: { confirm: "Confirm" } });
const loginI18n = new I18n("en", { en: { login: "Login" } });

const MyComponent = () => {
  const t = useTranslate();
  return (
    <div>
      <button>{t("confirm")}</button>
      <button>{t("login")}</button>
    </div>
  );
};

const App = () => {
  return (
    <I18nProvider i18n={baseI18n}>
      <I18nProvider i18n={loginI18n}>
        <MyComponent />
      </I18nProvider>
    </I18nProvider>
  );
};
```

### Trans Component

Insert React elements into a translated template message with `<Trans>`:

```tsx
import { I18n } from "@embra/i18n";
import { I18nProvider, Trans, useTranslate } from "@embra/i18n/react";

const locales = {
  en: {
    author: "CRIMX",
    fruit: "apple",
    eat: "{{name}} eats {{fruit}}.",
  },
};

const i18n = new I18n("en", locales);

const MyComponent = () => {
  const t = useTranslate();

  return (
    <Trans message={t("eat")}>
      <strong data-t-slot="name">{t("author")}</strong>
      <i style={{ color: "red" }} data-t-slot="fruit">
        {t("fruit")}
      </i>
    </Trans>
  );
};

const App = () => {
  return (
    <I18nProvider i18n={i18n}>
      <MyComponent />
    </I18nProvider>
  );
};
```

↓Outputs:

```tsx
<>
  <strong data-t-slot="name">CRIMX</strong> eats{" "}
  <i style={{ color: "red" }} data-t-slot="fruit">
    apple
  </i>
  .
</>;
```

`data-t-slot` can be omitted when there is only one placeholder:

```tsx
<Trans message="a{{b}}c">
  <h1>B</h1>
</Trans>;
```

↓Outputs:

```tsx
<>
  a<h1>B</h1>c
</>;
```

## Astro

For static Astro pages, create cached translation helpers and get `t` from the route language:

```astro
---
import { createStaticI18n } from "@embra/i18n/astro";

const locales = {
  en: {
    title: "Fruit stock",
    author: "CRIMX",
    fruit: "apple",
    eat: "{{name}} eats {{fruit}}.",
  },
  zh: {
    title: "水果库存",
    author: "CRIMX",
    fruit: "苹果",
    eat: "{{name}} 吃 {{fruit}}。",
  },
};

const { getT } = createStaticI18n({ locales, fallback: "en" });
const t = getT(Astro.params.lang);
---

<h1>{t("title")}</h1>
```

`fallback` is used as the default language when `lang` is omitted and as the fallback language when a key is missing.

Use the Astro `<Trans>` component when a translated message needs Astro slots:

```astro
---
import { createStaticI18n, Trans } from "@embra/i18n/astro";

const { getT } = createStaticI18n({ locales, fallback: "en" });
const t = getT(Astro.params.lang);
---

<Trans message={t("eat")}>
  <strong slot="name">{t("author")}</strong>
  <i slot="fruit" style="color: red">{t("fruit")}</i>
</Trans>
```

↓Outputs:

```html
<strong>CRIMX</strong>
eats <i style="color: red">apple</i>.
```

The default slot can be used when there is only one placeholder:

```astro
<Trans message="a{{b}}c">
  <strong>B</strong>
</Trans>
```

`@embra/i18n/astro` is rendered by Astro at build time or on the server. It does not add client-side language switching by itself; use a framework island if the translated component needs to update in the browser.

## VSCode Extension

`@embra/i18n` is compatible with [i18n Ally](https://github.com/lokalise/i18n-ally) for inline translation previews and locale management in VS Code.
