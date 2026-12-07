import { useMemo } from "react";
import { Store, type CompiledSchema, type StoreOptions } from "@kapoorlabs/kiara-ts";

/**
 * Creates (and memoizes) a prepared Kiara `Store` for the given schema and rows.
 *
 * The store is rebuilt whenever `schema`, `rows`, or the normalization profile
 * change, so pass a stable `rows` reference (for example from `useMemo` or
 * state) unless you want a rebuild on every render. Construction is
 * side-effect free, so it is safe under React StrictMode double rendering.
 */
export function useKiaraStore<T extends object>(
  schema: CompiledSchema<T>,
  rows: Iterable<T>,
  options?: StoreOptions,
): Store<T> {
  const normalizationProfile = options?.normalizationProfile;
  return useMemo(
    () => {
      const store = new Store(schema, options);
      store.loadRows(rows);
      store.prepare();
      return store;
    },
    // `rows` may be any iterable; callers opt into rebuilds by passing a new
    // reference, which is the standard React memoization contract.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [schema, rows, normalizationProfile],
  );
}