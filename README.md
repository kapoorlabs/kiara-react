# @kapoorlabs/kiara-react

React hooks for [kiara-ts](https://github.com/kapoorlabs/kiara-ts) — in-memory
structured and keyword search with field normalization, typo tolerance, and
zero server round-trips.

## Install

```bash
npm install @kapoorlabs/kiara-react @kapoorlabs/kiara-ts
```

`react >= 18` is a peer dependency. The package is ESM-only.

## Quick start

```tsx
import { defineSchema, textField, numberField, Operator } from "@kapoorlabs/kiara-ts";
import { useKiaraStore, useKiaraSearch, useKeywordSearch } from "@kapoorlabs/kiara-react";

interface Movie {
  title: string;
  year: number;
}

const movieSchema = defineSchema<Movie>([
  textField("title", { caseInsensitive: true }),
  numberField("year"),
]);

function MovieFinder({ movies }: { movies: Movie[] }) {
  const store = useKiaraStore(movieSchema, movies);
  const { results, error } = useKiaraSearch(
    store,
    [{ field: "year", operator: Operator.GREATER_THAN_OR_EQUAL, values: [2000] }],
  );
  const keyword = useKeywordSearch(store, "apolo");

  return (
    <ul>
      {results.map((movie) => (
        <li key={movie.title}>{movie.title}</li>
      ))}
    </ul>
  );
}
```

## Hooks

### `useKiaraStore(schema, rows, options?)`

Builds a prepared [`Store`](https://github.com/kapoorlabs/kiara-ts) from a
compiled schema and a row array, memoized on `[schema, rows, options]`. Rows
are re-indexed automatically whenever the array identity or the normalization
profile changes. Safe under React StrictMode double rendering.

### `useKiaraSearch(store | null, conditions, options?)`

Runs a structured search and returns `{ results, error }`. Invalid conditions
(for example, an operator a field does not support) are surfaced as `error`
instead of throwing during render, so condition state that starts incomplete
never crashes the component tree. Conditions are compared by serialized value,
so inline literals are safe. An empty condition list or a `null` store returns
no rows. Pass `{ limit }` to cap the number of returned rows.

### `useKeywordSearch(store | null, input, options?)`

Runs kiara-ts keyword search (typo tolerance and best/minimum match modes) and
returns a `KeywordSearchResult`: `{ results, matchedKeywords,
correctedKeywords, usedKeywords, truncated }`. Pass `{ mode: "minimum" }` for
minimum-match semantics.

The barrel also re-exports the kiara-ts symbols you usually need next to the
hooks: `createCondition`, `Operator`, `KeywordSearch`, plus the schema-builder
and result types.

## Notes

- **ESM-only.** The published `@kapoorlabs/kiara-ts` is ESM-only too, so no
  dual-format shims are involved.
- **pnpm strict node_modules:** import schema builders (`defineSchema`,
  `textField`, …) directly from `@kapoorlabs/kiara-ts` — it is a direct
  dependency of this package and also declared as one of yours.
- **Normalization profiles:** pass
  `{ normalizationProfile: NormalizationProfile.JAVA }` as the third argument
  of `useKiaraStore` to mirror the defaults of the Java kiara engine.

## License

MIT — see [LICENSE](./LICENSE).