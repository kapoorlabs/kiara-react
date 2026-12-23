import { useDeferredValue, useMemo } from "react";
import {
  KeywordSearch,
  QueryValidationError,
  type Condition,
  type FieldName,
  type KeywordSearchOptions,
  type Store,
} from "@kapoorlabs/kiara-ts";
import { collectFieldSuggestions } from "./use-kiara-suggestions.js";
import type { KeywordSearchMode } from "./use-keyword-search.js";

export type { KeywordSearchMode } from "./use-keyword-search.js";

export interface UseKiaraSearchBoxOptions<T extends object> {
  /** Structured conditions composed (AND) with the free-text query. */
  readonly conditions?: readonly Condition<T>[];
  /** Restrict the keyword search to these fields. */
  readonly fields?: readonly FieldName<T>[];
  /** Cap the number of returned rows. */
  readonly limit?: number;
  /** Which Kiara keyword strategy to run. Defaults to `"best"`. */
  readonly mode?: KeywordSearchMode;
  /** Field whose distinct values populate `suggestions`. Omit to skip the scan. */
  readonly suggestField?: FieldName<T>;
  /** Maximum number of suggestions. Defaults to all matches. */
  readonly suggestionLimit?: number;
  /** Compare suggestion prefixes case-insensitively. Defaults to `true`. */
  readonly suggestionCaseInsensitive?: boolean;
}

export interface KiaraSearchBoxState<T extends object> {
  /** The query the current results were computed for; lags the raw input by one deferred render while typing. */
  readonly query: string;
  /** Typo-tolerant matches for `query`, or the condition-filtered base dataset when the query is empty. */
  readonly results: readonly T[];
  /** The validation error raised for the current conditions or fields, or `null` when the search succeeded. */
  readonly error: QueryValidationError | null;
  /** Input tokens Kiara corrected, e.g. `{ wireles: "wireless" }` — fuel for "did you mean" UI. */
  readonly correctedKeywords: Readonly<Record<string, string>>;
  /** Dictionary terms that produced the current rows. */
  readonly matchedKeywords: readonly string[];
  /** Tokens actually used by the search. */
  readonly usedKeywords: readonly string[];
  /** `true` when the result list was capped by `limit`. */
  readonly truncated: boolean;
  /** Distinct `suggestField` values starting with `query`; empty unless `suggestField` is set. */
  readonly suggestions: readonly string[];
  /** `true` while the results still reflect the previous keystroke. */
  readonly isSearching: boolean;
}

const EMPTY_RESULTS: readonly never[] = [];
const EMPTY_KEYWORDS: readonly string[] = [];
const EMPTY_CORRECTIONS: Readonly<Record<string, string>> = {};
const EMPTY_SUGGESTIONS: readonly string[] = [];

function emptyState<T extends object>(
  query: string,
  suggestions: readonly string[],
  isSearching: boolean,
): KiaraSearchBoxState<T> {
  return {
    query,
    results: EMPTY_RESULTS,
    error: null,
    correctedKeywords: EMPTY_CORRECTIONS,
    matchedKeywords: EMPTY_KEYWORDS,
    usedKeywords: EMPTY_KEYWORDS,
    truncated: false,
    suggestions,
    isSearching,
  };
}

/**
 * Wires an entire search bar in one call: deferred query handling, typo-tolerant
 * keyword search, value suggestions, and correction diagnostics.
 *
 * Pass the raw input value and read everything else from the returned state —
 * no debounce timers, no manual memoization, no glue hooks:
 *
 * ```tsx
 * const box = useKiaraSearchBox(store, query, { suggestField: "title" });
 * ```
 *
 * Behavior:
 * - The query is deferred with React 18's `useDeferredValue`, so expensive
 *   stores keep typing responsive without timer-based debouncing; while a
 *   deferred render is pending, `isSearching` is `true` and `query` is the
 *   value the current results were computed for.
 * - An empty (whitespace-only) query means "no search active": results come
 *   from the structured conditions alone — or the unfiltered base dataset
 *   (bounded by `limit`) when there are none — matching `useKiaraSearch`'s
 *   empty-conditions contract.
 * - A non-empty query runs Kiara's keyword search (`bestMatch` by default),
 *   composed with `conditions` and restricted by `fields`.
 * - Invalid conditions or fields are surfaced through `error` (a
 *   `QueryValidationError`) instead of throwing during render, like every
 *   structured hook in this package.
 * - When `suggestField` is set, `suggestions` lists that field's distinct
 *   values starting with `query`, sorted alphabetically.
 *
 * Options are compared by serialized value, so inline option literals are safe
 * to use directly in the render body. A `null` store yields empty results and
 * suggestions.
 */
export function useKiaraSearchBox<T extends object>(
  store: Store<T> | null,
  input: string,
  options: UseKiaraSearchBoxOptions<T> = {},
): KiaraSearchBoxState<T> {
  const {
    conditions,
    fields,
    limit,
    mode = "best",
    suggestField,
    suggestionLimit,
    suggestionCaseInsensitive,
  } = options;

  const deferredQuery = useDeferredValue(input);
  const conditionsKey = JSON.stringify(conditions ?? []);
  const fieldsKey = JSON.stringify(fields ?? []);

  const suggestions = useMemo(
    () =>
      suggestField === undefined
        ? EMPTY_SUGGESTIONS
        : collectFieldSuggestions(store, suggestField, deferredQuery, {
            limit: suggestionLimit,
            caseInsensitive: suggestionCaseInsensitive,
          }),
    [store, suggestField, deferredQuery, suggestionLimit, suggestionCaseInsensitive],
  );

  return useMemo(() => {
    const isSearching = input !== deferredQuery;
    if (store === null) {
      return emptyState(deferredQuery, suggestions, isSearching);
    }

    const searchOptions: KeywordSearchOptions<T> = { limit, fields, conditions };
    try {
      if (deferredQuery.trim().length === 0) {
        // "No search active": the structured conditions alone decide the rows
        // (kiara-ts rejects empty condition lists, so fall back to the
        // unfiltered base dataset when there are none).
        const rows =
          conditions === undefined || conditions.length === 0
            ? store.queryAll(limit)
            : store.search(conditions, limit);
        return {
          query: deferredQuery,
          results: rows,
          error: null,
          correctedKeywords: EMPTY_CORRECTIONS,
          matchedKeywords: EMPTY_KEYWORDS,
          usedKeywords: EMPTY_KEYWORDS,
          truncated: false,
          suggestions,
          isSearching,
        };
      }

      const keywordSearch = new KeywordSearch(store);
      const result =
        mode === "minimum"
          ? keywordSearch.minimumMatch(deferredQuery, searchOptions)
          : keywordSearch.bestMatch(deferredQuery, searchOptions);
      return {
        query: deferredQuery,
        results: result.results,
        error: null,
        correctedKeywords: result.correctedKeywords,
        matchedKeywords: result.matchedKeywords,
        usedKeywords: result.usedKeywords,
        truncated: result.truncated,
        suggestions,
        isSearching,
      };
    } catch (error) {
      if (error instanceof QueryValidationError) {
        return { ...emptyState(deferredQuery, suggestions, isSearching), error };
      }
      throw error;
    }
    // Conditions and fields are intentionally keyed by their serialized value
    // rather than their (usually unstable) array identities.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, deferredQuery, input, conditionsKey, fieldsKey, mode, limit, suggestions]);

}
