import { describe, expect, it } from "vitest";

import { createTranslator, trans } from "../src";

describe("trans", () => {
  it("should return empty array for empty message", () => {
    expect(trans("", { a: 1 })).toEqual([]);
  });

  it("should return single-element array for plain text without placeholders", () => {
    expect(trans("Hello world", {})).toEqual(["Hello world"]);
  });

  it("should omit empty string slices at edges and between adjacent placeholders", () => {
    const nodeA = { id: "a" };
    const nodeB = { id: "b" };

    expect(trans("{{a}}", { a: nodeA })).toEqual([nodeA]);
    expect(trans("{{a}}{{b}}", { a: nodeA, b: nodeB })).toEqual([nodeA, nodeB]);
  });

  it("should interleave text and named slots", () => {
    const name = { tag: "strong", text: "CRIMX" };
    const fruit = { tag: "em", text: "apple" };

    expect(trans("Hi {{name}}, enjoy {{fruit}}!", { name, fruit })).toEqual(["Hi ", name, ", enjoy ", fruit, "!"]);
  });

  it("should reuse slot value for repeated placeholders", () => {
    const badge = { tag: "span" };
    expect(trans("{{b}} / {{b}}", { b: badge })).toEqual([badge, " / ", badge]);
  });

  it("should preserve unresolved placeholders for missing or undefined values", () => {
    const nodeA = { id: "a" };
    const maybeB: { id: string } | undefined = undefined;
    const result: Array<string | { id: string }> = trans("{{a}} {{b}} {{c}}", {
      a: nodeA,
      b: maybeB,
    });

    expect(result).toEqual([nodeA, " ", "{{b}}", " ", "{{c}}"]);
  });

  it("should pass through null and other falsy non-undefined slot values", () => {
    expect(
      trans("{{nullSlot}}|{{zero}}|{{bool}}|{{empty}}", {
        nullSlot: null,
        zero: 0,
        bool: false,
        empty: "",
      }),
    ).toEqual([null, "|", 0, "|", false, "|", ""]);
  });

  it("should ignore Object.prototype keys via Object.hasOwn", () => {
    expect(trans("{{toString}} & {{constructor}}", {})).toEqual(["{{toString}}", " & ", "{{constructor}}"]);
  });

  it("should work seamlessly with Readable-like objects and partial t() interpolation", () => {
    const t = createTranslator({
      "summary@1": "{{user}} selected 1 item",
      summary: "{{user}} selected {{@}} items",
    });
    const readableLike = { get: () => "Alice", set: () => {} };

    expect(trans(t("summary", { "@": 3 }), { user: readableLike })).toEqual([readableLike, " selected 3 items"]);
  });
});
