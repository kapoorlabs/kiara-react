import { useMemo } from "react";
import {
  KeywordSearch,
  type KeywordSearchOptions,
  type KeywordSearchResult,
  type Store,
} from "@kapoorlabs/kiara-ts";

export type KeywordSearchMode = "best" | "minimum";

export interface UseKeywordSearchOptions<T extends object> extends KeywordSearchOptions<T> {
  /** Which Kiara keyword strategy to run. Defaults to `"best"`. */
  readonly mode?: KeywordSearchMode;
}

const EMPTY_RESULTS: readonly never[] = [];

const EMPTY_RESULT: KeywordSearchResult<never> = {
  results: EMPTY_RESULTS,
  matchedKeywords: EMPTY_RESULTS,
  correctedKeywords: {},
  usedKeywords: EMPTY_RESULTS,
  truncated: false,
};

/**
 * Runs a typo-tolerant keyword search against a prepared store and returns
 * the matching rows together with Kiara's keyword diagnostics.
 *
 * The search is recomputed when the store, the input, or the options change.
 * Options are compared by value (serialized), so inline option literals are
 * safe to use directly in the render body. The input itself never needs to
 * match stored keywords exactly: Kiara corrects typos and reports the
 * corrections through `correctedKeywords`.
 */
export function useKeywordSearch<T extends object>(
  store: Store<T> | null,
  input: string | readonly string[],
  options: UseKeywordSearchOptions<T> = {},
): KeywordSearchResult<T> {
  const { mode = "best", limit, fields, conditions } = options;
  const optionsKey = JSON.stringify({ mode, limit, fields, conditions });
  return useMemo(
    () => {
      if (store === null) {
        return EMPTY_RESULT as KeywordSearchResult<T>;
      }
      const keywordSearch = new KeywordSearch(store);
      const searchOptions: KeywordSearchOptions<T> = { limit, fields, conditions };
      const result =
        mode === "minimum"
          ? keywordSearch.minimumMatch(input, searchOptions)
          : keywordSearch.bestMatch(input, searchOptions);
      return result;
    },
    // Options are intentionally keyed by their serialized value rather than
    // their (usually unstable) object identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [store, input, optionsKey],
  );
}