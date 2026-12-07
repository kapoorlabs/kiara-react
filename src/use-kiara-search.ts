import { useMemo } from "react";
import { QueryValidationError, type Condition, type Store } from "@kapoorlabs/kiara-ts";

export interface UseKiaraSearchResult<T extends object> {
  /** Matching rows, or an empty array when the store is missing or the conditions are invalid. */
  readonly results: readonly T[];
  /** The validation error raised for the current conditions, or `null` when the search succeeded. */
  readonly error: QueryValidationError | null;
}

const EMPTY_RESULTS: readonly never[] = [];

/**
 * Runs a structured search against a prepared store and returns its rows plus
 * any condition-validation error.
 *
 * Invalid conditions (for example an operator a field does not support) are
 * reported through `error` instead of throwing during render, so condition
 * state that starts incomplete never crashes the component tree. The check is
 * identical to the one `validateStructuredConditions` performs, and search
 * semantics are unchanged: conditions run in schema field order and an earlier
 * empty field short-circuits later ones.
 *
 * An empty condition list is the "no filter active" state: kiara-ts rejects
 * empty condition lists (`QUERY_EMPTY_CONDITIONS`), so the hook falls back to
 * the unfiltered base dataset (bounded by `limit`) instead of returning no
 * rows. A `null` store yields no rows.
 *
 * Conditions are compared by value (serialized), not by reference, so inline
 * condition literals are safe to use directly in the render body.
 */
export function useKiaraSearch<T extends object>(
  store: Store<T> | null,
  conditions: readonly Condition<T>[],
  options: { readonly limit?: number } = {},
): UseKiaraSearchResult<T> {
  const limit = options.limit;
  const conditionsKey = JSON.stringify(conditions);
  return useMemo(
    () => {
      if (store === null) {
        return { results: EMPTY_RESULTS, error: null };
      }
      if (conditions.length === 0) {
        // kiara-ts rejects empty condition lists (QUERY_EMPTY_CONDITIONS);
        // an inactive filter UI is a normal state, so fall back to the
        // unfiltered base dataset instead of returning no rows.
        return { results: store.queryAll(limit), error: null };
      }
      try {
        return { results: store.search(conditions, limit), error: null };
      } catch (error) {
        if (error instanceof QueryValidationError) {
          return { results: EMPTY_RESULTS, error };
        }
        throw error;
      }
    },
    // Conditions are intentionally keyed by their serialized value rather
    // than their (usually unstable) array identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [store, conditionsKey, limit],
  );
}