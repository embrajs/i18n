import { describe, expect, it } from "vitest";

import { createTranslator, type Locale, type LocaleFetcher, preloadTranslator } from "../src";

describe("createTranslator", () => {
  it("should translate flat and nested locale messages", () => {
    const t = createTranslator({
      name: "CRIMX",
      daily: { fruit: { stock: "apple" } },
    });

    expect(t("name")).toBe("CRIMX");
    expect(t("daily.fruit.stock")).toBe("apple");
    expect(t("missing")).toBe("missing");
    expect(t("missing", { a: 1 })).toBe("missing");
  });

  it("should interpolate template messages and modifiers", () => {
    const t = createTranslator({
      plain: "hello",
      intro: "{{name}} eats {{fruit}}",
      tuple: "{{0}} and {{1}}",
      apple: "{{@}} apples in {{place}}",
      "apple@0": "No apple in {{place}}",
      "apple@1": "An apple in {{place}}",
    });

    expect(t("plain", { unused: 1 })).toBe("hello");
    expect(t("intro", { name: "CRIMX", fruit: "apple" })).toBe("CRIMX eats apple");
    expect(t("intro", { name: "CRIMX" })).toBe("CRIMX eats {{fruit}}");
    expect(t("tuple", ["apple", "banana"])).toBe("apple and banana");
    expect(t("apple", { "@": 0, place: "basket" })).toBe("No apple in basket");
    expect(t("apple", { "@": 1, place: "basket" })).toBe("An apple in basket");
    expect(t("apple", { "@": 3, place: "basket" })).toBe("3 apples in basket");
  });

  it("should support fallback locale object and parent TFunction", () => {
    const rootT = createTranslator(
      {
        OK: "Root OK",
        cancel: "取消",
        greeting: "Hello {{name}}",
      },
      {
        sharedFallback: "From root fallback",
      },
    );

    const moduleEn: Locale = {
      OK: "Module EN OK",
      login: "Log in",
      "item@1": "One item",
      item: "{{@}} items",
    };

    const moduleZh: Locale = {
      OK: "OK",
      empty: "",
    };

    const t = createTranslator(moduleZh, createTranslator(moduleEn, rootT));

    // Value equal to key or empty string must not fall back
    expect(t("OK")).toBe("OK");
    expect(t("OK", { a: 1 })).toBe("OK");
    expect(t("empty")).toBe("");
    // Module fallback before parent
    expect(t("login")).toBe("Log in");
    expect(t("item", { "@": 1 })).toBe("One item");
    expect(t("item", { "@": 3 })).toBe("3 items");
    // Parent fallback
    expect(t("cancel")).toBe("取消");
    expect(t("greeting", { name: "World" })).toBe("Hello World");
    expect(t("sharedFallback")).toBe("From root fallback");
    // Terminal miss
    expect(t("unknown.key")).toBe("unknown.key");
  });
});

describe("preloadTranslator", () => {
  it("should preload primary locale without options", async () => {
    const calls: string[] = [];
    const fetcher: LocaleFetcher = async (lang) => {
      calls.push(lang);
      return { greeting: `hi-${lang}` };
    };

    const t = await preloadTranslator("en", fetcher);
    expect(calls).toEqual(["en"]);
    expect(t("greeting")).toBe("hi-en");
  });

  it("should preload primary and fallback locales in parallel and chain parent", async () => {
    const calls: string[] = [];
    const rootT = createTranslator({
      OK: "Root OK",
      common: { save: "保存" },
    });

    const locales: Record<string, Locale> = {
      en: {
        OK: "EN OK",
        title: "Sign in",
        onlyEn: "English fallback",
      },
      zh: {
        OK: "OK",
        title: "登录",
      },
    };

    const fetcher: LocaleFetcher = async (lang) => {
      calls.push(lang);
      return locales[lang];
    };

    const t = await preloadTranslator("zh", fetcher, {
      fallback: "en",
      parent: rootT,
    });

    expect(calls).toEqual(["zh", "en"]);
    expect(t("title")).toBe("登录");
    expect(t("OK")).toBe("OK");
    expect(t("onlyEn")).toBe("English fallback");
    expect(t("common.save")).toBe("保存");
    expect(t("missing")).toBe("missing");
  });

  it("should skip fetching fallback when fallback equals target lang", async () => {
    const calls: string[] = [];
    const rootT = createTranslator({ cancel: "Cancel" });
    const fetcher: LocaleFetcher = (lang) => {
      calls.push(lang);
      return { submit: "Submit" };
    };

    const t = await preloadTranslator("en", fetcher, {
      fallback: "en",
      parent: rootT,
    });

    expect(calls).toEqual(["en"]);
    expect(t("submit")).toBe("Submit");
    expect(t("cancel")).toBe("Cancel");
  });
});
