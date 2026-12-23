import { useCallback, useEffect, useState } from "react";

export interface UseKiaraQueryParamOptions {
  /**
   * Write with `replaceState` (no history entry per keystroke) instead of
   * `pushState`. Defaults to `true`.
   */
  readonly replace?: boolean;
}

function readParam(name: string): string | null {
  if (typeof window === "undefined" || typeof window.location === "undefined") {
    return null;
  }
  return new URLSearchParams(window.location.search).get(name);
}

/**
 * Keeps one URL search parameter in sync with a string of UI state — the
 * missing piece that makes a Kiara search shareable and back-button friendly.
 *
 * Pass the raw input value through it and the URL carries the search: `/?q=apolo+13`
 * reloads with the same query, the browser's back button walks through the
 * history, and copying the link shares the exact view. Pairs naturally with
 * `useKiaraSearchBox`:
 *
 * ```tsx
 * const [query, setQuery] = useKiaraQueryParam("q");
 * const box = useKiaraSearchBox(store, query, { suggestField: "title" });
 * ```
 *
 * The initial value is read from the URL once (falling back to
 * `defaultValue`); `popstate` events (back/forward navigation) re-read it.
 * Writes use `history.replaceState` by default — pass `{ replace: false }`
 * for one history entry per search. Setting the `defaultValue` removes the
 * parameter, so default-state links stay clean; other parameters are
 * preserved. Server-side rendering is safe: the state works, only the URL
 * writes are skipped.
 */
export function useKiaraQueryParam(
  name: string,
  defaultValue = "",
  options: UseKiaraQueryParamOptions = {},
): readonly [string, (next: string) => void] {
  const { replace = true } = options;
  const [value, setValue] = useState(() => readParam(name) ?? defaultValue);

  const setParam = useCallback(
    (next: string) => {
      setValue(next);
      if (
        typeof window === "undefined" ||
        typeof window.location === "undefined" ||
        typeof window.history === "undefined"
      ) {
        return;
      }
      const url = new URL(window.location.href);
      if (next === defaultValue) {
        url.searchParams.delete(name);
      } else {
        url.searchParams.set(name, next);
      }
      const method = replace ? "replaceState" : "pushState";
      window.history[method](window.history.state, "", url);
    },
    [name, defaultValue, replace],
  );

  useEffect(() => {
    if (typeof window === "undefined") {
      return undefined;
    }
    const onPopState = () => {
      setValue(readParam(name) ?? defaultValue);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [name, defaultValue]);

  return [value, setParam] as const;
}