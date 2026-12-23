import { useMemo } from "react";
import type { FieldName, Store } from "@kapoorlabs/kiara-ts";

export interface UseKiaraSuggestionsOptions {
  /** Maximum number of suggestions to return. Defaults to all matches. */
  readonly limit?: number;
  /** Compare the prefix case-insensitively. Defaults to `true`. */
  readonly caseInsensitive?: boolean;
}

const EMPTY_SUGGESTIONS: readonly string[] = [];

/**
 * Scans the store's rows for distinct values of `field` starting with
 * `prefix`, sorted alphabetically. Shared by `useKiaraSuggestions` and
 * `useKiaraSearchBox`; prefer the hooks over calling this directly.
 */
export function collectFieldSuggestions<T extends object>(
  store: Store<T> | null,
  field: FieldName<T>,
  prefix: string,
  options: { readonly limit?: number; readonly caseInsensitive?: boolean } = {},
): readonly string[] {
  const { limit, caseInsensitive = true } = options;
  if (store === null || prefix.length === 0) {
    return EMPTY_SUGGESTIONS;
  }
  const needle = caseInsensitive ? prefix.toLowerCase() : prefix;
  const matches = new Set<string>();
  for (const row of store.queryAll()) {
    const value = row[field];
    if (value === null || value === undefined) {
      continue;
    }
    const text = String(value);
    const candidate = caseInsensitive ? text.toLowerCase() : text;
    if (candidate.startsWith(needle)) {
      matches.add(text);
    }
  }
  const sorted = [...matches].sort((a, b) => a.localeCompare(b));
  return limit === undefined ? sorted : sorted.slice(0, limit);
}

/**
 * Returns the distinct values of a schema field that start with `prefix`,
 * sorted alphabetically, for building filter dropdowns and type-ahead inputs.
 *
 * Values are matched against their string form (numbers are stringified), so
 * the same hook serves text facets like `title` and numeric facets like
 * `year`. The scan runs over the store's rows on each prefix change, so
 * debounce the input for very large datasets — or use `useKiaraSearchBox`,
 * which defers this work off the critical typing path. Kiara TS's trie-based
 * `DictionaryTrie` remains the tool for fully index-backed completion.
 */
export function useKiaraSuggestions<T extends object>(
  store: Store<T> | null,
  field: FieldName<T>,
  prefix: string,
  options: UseKiaraSuggestionsOptions = {},
): readonly string[] {
  const { limit, caseInsensitive = true } = options;
  return useMemo(
    () => collectFieldSuggestions(store, field, prefix, { limit, caseInsensitive }),
    [store, field, prefix, limit, caseInsensitive],
  );
}