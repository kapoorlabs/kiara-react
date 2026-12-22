import { useMemo } from "react";
import {
  QueryValidationError,
  type Condition,
  type FieldName,
  type Store,
} from "@kapoorlabs/kiara-ts";

export interface KiaraFacet {
  /** The distinct value in its string form (numbers are stringified). */
  readonly value: string;
  /** How many rows carrying that value matched the conditions. */
  readonly count: number;
}

export interface UseKiaraFacetsResult {
  /** Distinct values with their match counts, sorted per `sortBy`. */
  readonly facets: readonly KiaraFacet[];
  /** The validation error raised for the conditions, or `null` when they are valid. */
  readonly error: QueryValidationError | null;
}

export interface UseKiaraFacetsOptions {
  /** Maximum number of facets to return, after sorting. Defaults to all. */
  readonly limit?: number;
  /** Sort facets by descending `"count"` (ties broken alphabetically) or by `"value"`. Defaults to `"count"`. */
  readonly sortBy?: "count" | "value";
}

const NO_FACETS: readonly KiaraFacet[] = [];

/**
 * Counts, for each distinct value of a schema field, how many rows match the
 * given conditions — the data behind a filter sidebar ("Action (12) · Drama
 * (7)").
 *
 * Pass the same conditions you hand to `useKiaraSearch` to count within the
 * current result set. To facet the field that the filters themselves select,
 * pass the conditions *without* that field's own condition, so the sidebar
 * keeps meaningful counts for the unselected values:
 *
 * ```tsx
 * const { facets } = useKiaraFacets(store, "genre", conditionsWithoutGenre);
 * ```
 *
 * With no conditions the counts cover the whole base dataset. Invalid
 * conditions are surfaced through `error` (a `QueryValidationError`) instead
 * of throwing during render, like every structured hook in this package.
 * Values are counted in their string form (numbers are stringified), so the
 * same hook serves text facets like `genre` and numeric facets like `year`.
 *
 * Conditions are compared by serialized value, so inline condition literals
 * are safe to use directly in the render body. A `null` store yields no
 * facets.
 */
export function useKiaraFacets<T extends object>(
  store: Store<T> | null,
  field: FieldName<T>,
  conditions: readonly Condition<T>[] = [],
  options: UseKiaraFacetsOptions = {},
): UseKiaraFacetsResult {
  const { limit, sortBy = "count" } = options;
  const conditionsKey = JSON.stringify(conditions);
  return useMemo(
    () => {
      if (store === null) {
        return { facets: NO_FACETS, error: null };
      }
      let rows: readonly T[];
      try {
        // Counts must cover every matching row, so no limit is applied here.
        rows = conditions.length === 0 ? store.queryAll() : store.search(conditions);
      } catch (error) {
        if (error instanceof QueryValidationError) {
          return { facets: NO_FACETS, error };
        }
        throw error;
      }
      const counts = new Map<string, number>();
      for (const row of rows) {
        const value = row[field];
        if (value === null || value === undefined) {
          continue;
        }
        const text = String(value);
        counts.set(text, (counts.get(text) ?? 0) + 1);
      }
      const facets = [...counts.entries()].map(([value, count]) => ({ value, count }));
      facets.sort(
        sortBy === "value"
          ? (a, b) => a.value.localeCompare(b.value)
          : (a, b) => b.count - a.count || a.value.localeCompare(b.value),
      );
      return {
        facets: limit === undefined ? facets : facets.slice(0, limit),
        error: null,
      };
    },
    // Conditions are intentionally keyed by their serialized value rather
    // than their (usually unstable) array identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [store, field, conditionsKey, limit, sortBy],
  );
}