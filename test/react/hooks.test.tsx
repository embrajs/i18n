// @vitest-environment jsdom
/** biome-ignore-all lint/correctness/useHookAtTopLevel: test error */

import { I18n, type Locales } from "@embra/i18n";
import { act, renderHook } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { describe, expect, it } from "vitest";

import { I18nProvider, useI18n, useLang, useTranslate } from "../../src/react";

describe("useI18n", () => {
  it("should get i18n instance", () => {
    const locales: Locales = { en: { fruit: "apple" } };
    const i18n = new I18n("en", locales);
    const wrapper: React.FC<PropsWithChildren> = ({ children }) => <I18nProvider i18n={i18n}>{children}</I18nProvider>;
    const { result } = renderHook(() => useI18n(), { wrapper });

    expect(result.current).toBe(i18n);
  });

  it("should throw error if no i18n context", () => {
    const { result } = renderHook(() => {
      try {
        return useI18n();
      } catch (e) {
        return e;
      }
    });
    expect(result.current).toBeInstanceOf(Error);
  });

  it("should return undefined if optional and no i18n context", () => {
    const { result } = renderHook(() => useI18n(true));
    expect(result.current).toBeUndefined();
  });

  it("should not re-render on language change", async () => {
    const locales: Locales = { en: { fruit: "apple" }, zh: { fruit: "苹果" } };
    const i18n = new I18n("en", locales);
    let renders = 0;
    const wrapper: React.FC<PropsWithChildren> = ({ children }) => <I18nProvider i18n={i18n}>{children}</I18nProvider>;
    const { result } = renderHook(
      () => {
        renders++;
        return useI18n();
      },
      { wrapper },
    );

    expect(result.current).toBe(i18n);
    expect(renders).toBe(1);

    await act(async () => i18n.switchLang("zh"));
    expect(renders).toBe(1);
  });
});

describe("useTranslate", () => {
  it("should get t function", () => {
    const locales: Locales = { en: { apple: "apple" } };
    const i18n = new I18n("en", locales);
    const wrapper: React.FC<PropsWithChildren> = ({ children }) => <I18nProvider i18n={i18n}>{children}</I18nProvider>;
    const { result } = renderHook(() => useTranslate(), { wrapper });

    expect(result.current("apple")).toBe("apple");
  });

  it("should update t function", async () => {
    const locales: Locales = { en: { apple: "apple" }, zh: { apple: "苹果" } };
    const i18n = new I18n("en", locales);
    const wrapper: React.FC<PropsWithChildren> = ({ children }) => <I18nProvider i18n={i18n}>{children}</I18nProvider>;
    const { result } = renderHook(() => useTranslate(), { wrapper });

    expect(result.current("apple")).toBe("apple");

    await act(async () => i18n.switchLang("zh"));

    expect(result.current("apple")).toBe("苹果");
  });

  it("should fallback to outer t function", () => {
    const locales1: Locales = { en: { apple: "apple_en", empty: "outer", OK: "Outer OK" } };
    const i18n1 = new I18n("en", locales1);
    const locales2: Locales = { en: { banana: "banana_en", empty: "", OK: "OK" } };
    const i18n2 = new I18n("en", locales2);
    const locales3: Locales = { en: { fruit: "fruit_en" } };
    const i18n3 = new I18n("en", locales3);
    const wrapper: React.FC<PropsWithChildren> = ({ children }) => (
      <I18nProvider i18n={i18n1}>
        <I18nProvider i18n={i18n2}>
          <I18nProvider i18n={i18n3}>{children}</I18nProvider>
        </I18nProvider>
      </I18nProvider>
    );
    const { result } = renderHook(() => useTranslate(), { wrapper });

    expect(result.current("apple")).toBe("apple_en");
    expect(result.current("banana")).toBe("banana_en");
    expect(result.current("fruit")).toBe("fruit_en");
    expect(result.current("empty")).toBe("");
    expect(result.current("OK")).toBe("OK");
    expect(result.current("not exist")).toBe("not exist");
  });

  it("should update cascading t function when outer i18n changes lang", async () => {
    const outer = new I18n("en", { en: { apple: "apple" }, zh: { apple: "苹果" } });
    const inner = new I18n("en", { en: { banana: "banana" } });
    const wrapper: React.FC<PropsWithChildren> = ({ children }) => (
      <I18nProvider i18n={outer}>
        <I18nProvider i18n={inner}>{children}</I18nProvider>
      </I18nProvider>
    );
    const { result } = renderHook(() => useTranslate(), { wrapper });

    expect(result.current("apple")).toBe("apple");
    await act(async () => outer.switchLang("zh"));
    expect(result.current("apple")).toBe("苹果");
  });

  it("should throw error if no i18n context", () => {
    const { result } = renderHook(() => {
      try {
        return useTranslate();
      } catch (e) {
        return e;
      }
    });
    expect(result.current).toBeInstanceOf(Error);
  });

  it("should return undefined if optional and no i18n context", () => {
    const { result } = renderHook(() => useTranslate(true));
    expect(result.current).toBeUndefined();
  });
});

describe("useLang", () => {
  it("should get lang", () => {
    const locales: Locales = { en: { apple: "apple" } };
    const i18n = new I18n("en", locales);
    const wrapper: React.FC<PropsWithChildren> = ({ children }) => <I18nProvider i18n={i18n}>{children}</I18nProvider>;
    const { result } = renderHook(() => useLang(), { wrapper });

    expect(result.current).toBe(i18n.lang);
  });

  it("should update lang", async () => {
    const locales: Locales = { en: { apple: "apple" }, zh: { apple: "苹果" } };
    const i18n = new I18n("en", locales);
    const wrapper: React.FC<PropsWithChildren> = ({ children }) => <I18nProvider i18n={i18n}>{children}</I18nProvider>;
    const { result } = renderHook(() => useLang(), { wrapper });

    expect(result.current).toBe("en");

    await act(async () => i18n.switchLang("zh"));

    expect(result.current).toBe("zh");
  });

  it("should return undefined if optional and no i18n context", () => {
    const { result } = renderHook(() => useLang(true));
    expect(result.current).toBeUndefined();
  });
});
