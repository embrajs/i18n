/**
 * Split a translation template message by `{{slot}}` placeholders and interleave named slot values.
 *
 * Unresolved placeholders (missing key or `undefined` value) are preserved verbatim as `"{{slot}}"`.
 * Empty string slices are omitted.
 *
 * @example
 * ```ts
 * const name = Object.assign(document.createElement("strong"), { textContent: "CRIMX" });
 * const fruit = Object.assign(document.createElement("em"), { textContent: t("apple") });
 *
 * trans(t("eat"), { name, fruit });
 * // => [HTMLElement, " eats ", HTMLElement, "."]
 * ```
 */
export const trans = <T>(
  message: string,
  slots: { readonly [key: string]: T },
): Array<string | Exclude<T, undefined>> => {
  const out: Array<string | Exclude<T, undefined>> = [];
  const matchArgs = /{{(\S+?)}}/g;
  let match: RegExpExecArray | null;
  let pointer = 0;
  while ((match = matchArgs.exec(message))) {
    if (match.index > pointer) {
      out.push(message.slice(pointer, match.index));
    }
    const key = match[1];
    const value = Object.hasOwn(slots, key) ? slots[key] : undefined;
    out.push(value !== undefined ? (value as Exclude<T, undefined>) : match[0]);
    pointer = matchArgs.lastIndex;
  }
  if (pointer < message.length) {
    out.push(message.slice(pointer));
  }
  return out;
};
