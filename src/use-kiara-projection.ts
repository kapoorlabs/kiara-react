import { useMemo } from "react";
import {
  QueryValidationError,
  type Condition,
  type FieldName,
  type Store,
} from "@kapoorlabs/kiara-ts";

export interface UseKiaraProjectionResult<T extends object, K extends FieldName<T>> {
  /** Projected rows, or an empty array when the store is missing or the conditions are invalid. */
  readonly results: readonly Pick<T, K>[];
  /** The validation error raised for the current conditions, or `null` when the search succeeded. */
  readonly error: QueryValidationError | null;
}

const EMPTY_ROWS: readonly never[] = [];

function projectRow<T extends object, K extends FieldName<T>>(
  row: T,
  fields: readonly K[],
): Pick<T, K> {
  return Object.fromEntries(fields.map((field) => [field, row[field]])) as Pick<T, K>;
}

/**
 * Runs a structured search and returns only the selected fields of each
 * matching row (`Store.searchProjection`), keeping rendered payloads small.
 *
 * Follows the same contract as `useKiaraSearch`: a `null` store yields no
 * rows, invalid conditions are surfaced through `error` instead of throwing
 * during render, and an empty condition list falls back to the unfiltered
 * base dataset (projected), so an inactive filter UI still shows data.
 *
 * Conditions and fields are compared by serialized value, so inline literals
 * are safe to use directly in the render body.
 */
export function useKiaraProjection<T extends object, K extends FieldName<T>>(
  store: Store<T> | null,
  conditions: readonly Condition<T>[],
  fields: readonly K[],
  options: { readonly limit?: number } = {},
): UseKiaraProjectionResult<T, K> {
  const limit = options.limit;
  const conditionsKey = JSON.stringify(conditions);
  const fieldsKey = JSON.stringify(fields);
  return useMemo(
    () => {
      if (store === null) {
        return { results: EMPTY_ROWS, error: null };
      }
      if (conditions.length === 0) {
        return {
          results: store.queryAll(limit).map((row) => projectRow(row, fields)),
          error: null,
        };
      }
      try {
        return {
          results: store.searchProjection(conditions, fields, limit),
          error: null,
        };
      } catch (error) {
        if (error instanceof QueryValidationError) {
          return { results: EMPTY_ROWS, error };
        }
        throw error;
      }
    },
    // Conditions and fields are intentionally keyed by their serialized value
    // rather than their (usually unstable) array identities.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [store, conditionsKey, fieldsKey, limit],
  );
}