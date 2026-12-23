# @kapoorlabs/kiara-react

React hooks for [Kiara TS](https://github.com/kapoorlabs/kiara-ts) — a
zero-dependency, browser-first search engine for in-memory data. The hooks bind
a prepared Kiara `Store` to React: schema-bound store creation, structured
filters, field projections, value suggestions, and typo-tolerant keyword
search, with no server round-trips.

This package is a thin, typed binding layer. The engine, its query semantics,
and its advanced features (Web Workers, the query interpreter, decorator
schemas) live in [Kiara TS](https://github.com/kapoorlabs/kiara-ts); each
section below links to the matching Kiara TS documentation.

**Try it live:** the [movie search demo](https://kapoorlabs.github.io/kiara-react/)
is a complete search box built with `useKiaraSearchBox` —
[source](./examples/movie-search).

[![npm](https://img.shields.io/npm/v/@kapoorlabs/kiara-react)](https://www.npmjs.com/package/@kapoorlabs/kiara-react)
[![downloads](https://img.shields.io/npm/dw/@kapoorlabs/kiara-react)](https://www.npmjs.com/package/@kapoorlabs/kiara-react)
[![license](https://img.shields.io/npm/l/@kapoorlabs/kiara-react)](./LICENSE)
[![CI](https://github.com/kapoorlabs/kiara-react/actions/workflows/ci.yml/badge.svg)](https://github.com/kapoorlabs/kiara-react/actions/workflows/ci.yml)

## Install

```bash
npm install @kapoorlabs/kiara-react @kapoorlabs/kiara-ts
```

`react >= 18` is a peer dependency. The package is ESM-only.

## Mental model

1. **Define a schema** with Kiara TS schema builders (`defineSchema`,
   `textField`, `numberField`, …) — or decorators, in Kiara TS directly.
2. **`useKiaraStore`** builds the `Store`, loads your rows, and calls
   `prepare()` — Kiara builds its internal indexes so any combination of
   searchable fields works without you designing one.
3. **Pass the store to a search hook.** Hooks run during render, memoize on
   serialized inputs, and return plain data.
4. **Every search hook returns `{ results, error }`** (or a plain array for
   suggestions). Validation problems arrive as a value — an invalid query never
   throws during render and never crashes the component tree.

When the `rows` identity changes, the store is rebuilt and re-indexed. When a
hook's inputs change (compared by serialized value, so inline literals are
safe), the search re-runs.

## Which hook do I need?

| You want… | Use |
| --- | --- |
| A complete search box: typo tolerance, suggestions, "did you mean" — in one call | **`useKiaraSearchBox`** |
| Structured filtering driven by UI state (checkboxes, ranges, facets) | `useKiaraSearch` |
| Keyword search with full diagnostics, custom composition | `useKeywordSearch` |
| Only a few fields per row (large lists) | `useKiaraProjection` |
| Autocomplete values for a filter facet | `useKiaraSuggestions` |
| Per-value counts for a filter sidebar ("Drama (12) · Action (7)") | `useKiaraFacets` |
| Pages, totals, and prev/next for a result set | `useKiaraPagination` |
| A query parameter kept in sync with the URL (shareable searches) | `useKiaraQueryParam` |
| `<mark>` runs for the tokens a keyword search matched | `highlightSegments` |
| The prepared store itself | `useKiaraStore` |

## Quick start

```tsx
import { useState } from "react";
import {
  defineSchema,
  numberField,
  textField,
  Operator,
  type Condition,
} from "@kapoorlabs/kiara-ts";
import { useKiaraStore, useKiaraSearch } from "@kapoorlabs/kiara-react";

interface Movie {
  title: string;
  year: number;
}

const movieSchema = defineSchema<Movie>([
  textField("title", { caseInsensitive: true }),
  numberField("year"),
]);

function MovieList({ movies }: { movies: Movie[] }) {
  const [minYear, setMinYear] = useState(2000);
  const store = useKiaraStore(movieSchema, movies);

  const conditions: Condition<Movie>[] =
    minYear === null
      ? []
      : [
          {
            field: "year",
            operator: Operator.GREATER_THAN_EQUAL,
            values: [minYear],
          },
        ];
  const { results, error } = useKiaraSearch(store, conditions);

  if (error) {
    return <p>Invalid filter: {error.message}</p>;
  }

  return (
    <>
      <input
        type="number"
        value={minYear ?? ""}
        onChange={(event) =>
          setMinYear(event.target.value === "" ? null : Number(event.target.value))
        }
      />
      <ul>
        {results.map((movie) => (
          <li key={movie.title}>
            {movie.title} ({movie.year})
          </li>
        ))}
      </ul>
    </>
  );
}
```

## Search box in one call

`useKiaraSearchBox` composes the structured and keyword layers into a single
hook for the most common need — a search input. One call gives you results,
suggestions, "did you mean" corrections, validation errors, and an
`isSearching` flag:

```tsx
import { useKiaraSearchBox } from "@kapoorlabs/kiara-react";

function SearchBar({ store }: { store: Store<Movie> }) {
  const [input, setInput] = useState("");
  const box = useKiaraSearchBox(store, input, {
    suggestField: "title",
    suggestionLimit: 6,
  });

  return (
    <>
      <input
        value={input}
        onChange={(event) => setInput(event.target.value)}
        placeholder="Search movies…"
      />
      {box.error && <p role="alert">Invalid query: {box.error.message}</p>}

      <ul aria-label="Suggestions">
        {box.suggestions.map((suggestion) => (
          <li key={suggestion}>
            <button type="button" onClick={() => setInput(suggestion)}>
              {suggestion}
            </button>
          </li>
        ))}
      </ul>

      {Object.entries(box.correctedKeywords).map(([from, to]) => (
        <button key={from} onClick={() => setInput(to)}>
          Did you mean {to}?
        </button>
      ))}

      <ul>
        {box.results.map((movie) => (
          <li key={movie.title}>{movie.title}</li>
        ))}
      </ul>
    </>
  );
}
```

What you get per keystroke:

- **Typo-tolerant results** — keyword search over the store's dictionaries
  (see use case 3 for correction semantics).
- **Suggestions** for `suggestField` when the query is a partial word.
- **Structured filters still apply** — pass `{ conditions }` and they compose
  with the free-text query; with an empty query the conditions alone define the
  result set.
- **`isSearching`** — `true` between a keystroke and the deferred search, so
  you can show a spinner without any debounce timers.
- **Errors as values** — an invalid query surfaces `QueryValidationError` in
  `box.error` and never throws during render.

For a complete, running version of this code see
[examples/movie-search](./examples/movie-search) — it is the source of the
live demo linked above.

## Use cases

### 1. Filter a list with structured conditions

Build a `Condition[]` from UI state and hand it to `useKiaraSearch`. Conditions
are AND-combined in schema field order, and operators are validated against the
schema — an operator a field does not support reaches the component as `error`,
not as an exception.

```tsx
const conditions = [
  { field: "genre", operator: Operator.EQUAL, values: ["sci-fi"] },
  { field: "year", operator: Operator.GREATER_THAN_EQUAL, values: [2000] },
];
const { results, error } = useKiaraSearch(store, conditions, { limit: 50 });
```

Pass `{ limit }` to cap the number of returned rows.

### 2. No filter active yet — show the base dataset

An empty condition list means "no filter is active". Kiara TS itself rejects
empty condition lists (`QUERY_EMPTY_CONDITIONS`); the hooks absorb that rule
and return the **unfiltered base dataset** (bounded by `limit` if given), so an
inactive filter UI shows data instead of an empty page:

```tsx
const { results } = useKiaraSearch(store, activeFilters);
// activeFilters = []  ->  results = all rows (up to limit)
// activeFilters = [...]  ->  results = matching rows only
```

The same rule applies to `useKiaraProjection` (projected base dataset).

### 3. Search as you type, with typos

`useKeywordSearch` runs Kiara's keyword search over the store's dictionaries.
You get typo tolerance plus the diagnostics needed to explain the result in the
UI: `matchedKeywords` (which dictionary terms matched), `correctedKeywords`
(which inputs were corrected to what), `usedKeywords`, and a `truncated` flag.

```tsx
const keyword = useKeywordSearch(store, query, { limit: 20 });
// keyword.results            -> matching rows
// keyword.correctedKeywords  -> { "matric": "matrix", ... }
// keyword.matchedKeywords    -> dictionary terms that produced the rows
```

**Typo correction is opt-in per field.** Correction kicks in only when a token
has no match in the field's dictionary, and only if the schema field declared
`oneEditAway: true` (or `predictable: true`) — the dictionary then keeps a
one-edit index:

```tsx
// correction-capable dictionary
textField("title", { caseInsensitive: true, oneEditAway: true });
```

Without that flag a misspelled token simply contributes nothing (other tokens
still narrow the results), and `correctedKeywords` stays empty. On a small
dataset an uncorrectable token contributes nothing rather than failing the
whole query — `"apolo 13"` still matches *Apollo 13* through the `"13"` token.
Pass `{ fields }` to restrict the search to specific fields, `{ conditions }`
to combine keyword search with structured filters, and `{ mode: "minimum" }`
for minimum-match semantics. To get all of this wired to an input — plus
suggestions and correction chips — prefer `useKiaraSearchBox` (see "Search box
in one call" above).

### 4. Render only the fields you need (projections)

`useKiaraProjection` wraps `Store.searchProjection`: full structured-query
filtering, but each result contains only the fields you select — useful for
large lists where per-row payload matters.

```tsx
const { results } = useKiaraProjection(
  store,
  [{ field: "year", operator: Operator.GREATER_THAN_EQUAL, values: [2000] }],
  ["title", "year"],
);
// results: { title: string; year: number }[] — no other fields
```

### 5. Suggest values for a filter (autocomplete)

`useKiaraSuggestions` returns the distinct values of a schema field that start
with a prefix — sorted alphabetically, deduplicated, and matched
case-insensitively by default. Values are matched against their string form
(numbers are stringified), so the same hook powers text facets (`title`) and
numeric facets (`year`):

```tsx
const titleSuggestions = useKiaraSuggestions(store, "title", input, { limit: 8 });
const yearSuggestions = useKiaraSuggestions(store, "year", yearInput, { limit: 8 });
```

The scan runs over the store's rows on each prefix change — debounce the input
for very large datasets, or use `useKiaraSearchBox`, which defers updates with
React 18's `useDeferredValue` out of the box. For fully index-backed
completion, Kiara TS exposes its trie directly (`DictionaryTrie`).

### 6. Surface invalid queries inline

A condition referencing an unknown field, or an operator the field does not
support, is returned as `error` — an instance of Kiara TS's
`QueryValidationError` (re-exported by this package for `instanceof` checks) —
while `results` stays an empty array:

```tsx
const { results, error } = useKiaraSearch(store, conditions);
if (error) {
  return <p role="alert">Invalid filter: {error.message}</p>;
}
```

### 7. Show per-value counts for filter chips (facets)

`useKiaraFacets` counts, for each distinct value of a schema field, how many
rows match the given conditions — the data behind a "Drama (12) · Action (7)"
filter sidebar. Pass the conditions *without* the facet field's own condition
so the unselected values keep meaningful counts:

```tsx
const { facets } = useKiaraFacets(store, "genre", conditionsWithoutGenre);
// facets: [{ value: "Drama", count: 12 }, { value: "Action", count: 7 }, …]
```

### 8. Paginate a result set

`useKiaraPagination` slices an already-computed result set into pages, with
the totals and clamping a pagination bar needs. Pass the **full** result set
(omit `limit` on the search hook) and render the paged slice — it composes
with every search hook:

```tsx
const { results } = useKiaraSearch(store, conditions);
const pagination = useKiaraPagination(results, { page, pageSize: 20 });
// pagination.rows · totalPages · hasNext/hasPrevious · clamped pagination.page
```

### 9. Keep the query in the URL

`useKiaraQueryParam` syncs one URL search parameter with a string of state, so
`/?q=apolo+13` reloads with the same search, the back button walks through
history, and copying the link shares the exact view:

```tsx
const [query, setQuery] = useKiaraQueryParam("q");
const box = useKiaraSearchBox(store, query, { suggestField: "title" });
```

### 10. Highlight the matched tokens

`highlightSegments` splits a string into matched and unmatched runs — pair it
with the `usedKeywords` a keyword search returns and render `<mark>`:

```tsx
{highlightSegments(movie.title, box.usedKeywords).map((segment, i) =>
  segment.matched ? <mark key={i}>{segment.text}</mark> : segment.text,
)}
```

## API reference

### `useKiaraStore(schema, rows, options?)`

Builds a prepared `Store<T>` from a compiled schema and a row iterable.
Memoized on `[schema, rows, normalizationProfile]`; rows are re-indexed
whenever the array identity changes. Side-effect free, so it is safe under
React StrictMode double rendering. Pass
`{ normalizationProfile: NormalizationProfile.JAVA }` to mirror the Java
engine's defaults.

### `useKiaraSearchBox(store | null, input, options?)`

The one-call search box: composes keyword search, structured conditions, and
field suggestions for a text input. Returns `KiaraSearchBoxState<T>`:
`{ results, error, correctedKeywords, matchedKeywords, usedKeywords, truncated,
suggestions, isSearching }` — `query` mirrors the deferred input actually
searched. Options: `{ mode, limit, fields, conditions, suggestField,
suggestionLimit, suggestionCaseInsensitive }`. An empty query runs the
structured search alone (conditions, or the base dataset when there are none);
a `null` store yields an empty state; invalid input surfaces
`QueryValidationError` as `error`. Input updates are deferred with
`useDeferredValue` — no debounce timers, SSR-safe.

### `useKiaraSearch(store | null, conditions, options?)`

Runs a structured search; returns `{ results, error }`. Invalid conditions are
surfaced as `error` instead of throwing during render. An empty condition list
returns the unfiltered base dataset (bounded by `limit`); a `null` store
returns no rows. Conditions are compared by serialized value, so inline
literals are safe in the render body.

### `useKeywordSearch(store | null, input, options?)`

Runs Kiara keyword search (`bestMatch` by default, `"minimum"` mode available)
and returns the full `KeywordSearchResult`: `{ results, matchedKeywords,
correctedKeywords, usedKeywords, truncated }`. Accepts `{ mode, limit, fields,
conditions }`; `conditions` composes keyword search with structured filters.

### `useKiaraProjection(store | null, conditions, fields, options?)`

Runs a structured search and returns only `fields` of each matching row as
`{ results, error }` (`readonly Pick<T, K>[]`). Follows the same
empty-conditions and error contract as `useKiaraSearch`.

### `useKiaraSuggestions(store | null, field, prefix, options?)`

Returns `readonly string[]` — the distinct values of `field` starting with
`prefix`, sorted alphabetically. Options: `{ limit, caseInsensitive }` (default
case-insensitive). Returns `[]` for a `null` store or an empty prefix.

### `useKiaraFacets(store | null, field, conditions?, options?)`

Counts distinct values of `field` over the rows matching `conditions` (the
whole base dataset when omitted) and returns `{ facets, error }` —
`facets` is `readonly KiaraFacet[]` of `{ value, count }`. Sorted by
descending count (alphabetical tie-break); `{ sortBy: "value" }` sorts
alphabetically and `{ limit }` caps the list after sorting. To facet the field
the filters themselves select, pass the conditions *without* that field's own
condition. Invalid conditions surface as `error` (`QueryValidationError`)
instead of throwing during render.

### `useKiaraPagination(rows, options?)`

Slices an already-computed result set into pages and returns
`{ rows, total, page, pageSize, totalPages, hasNext, hasPrevious }`. Pass the
**full** result set (omit `limit` on the search hook) and render the paged
slice; `page` is clamped into `[1, totalPages]`, so render controls from the
returned (clamped) `page` rather than the raw option — a stale high page never
renders an empty list. The engine has no offset API, so paginating a query
means materializing all matches first — fine for in-memory data.

### `useKiaraQueryParam(name, defaultValue?, options?)`

Keeps one URL search parameter in sync with a string of state; returns
`readonly [value, setValue]`. The initial value is read from the URL once and
`popstate` events (back/forward) re-read it. Writes use
`history.replaceState` by default — pass `{ replace: false }` for one history
entry per write. Setting `defaultValue` removes the parameter, so
default-state links stay clean, and other parameters are preserved. SSR-safe:
the state works, only the URL writes are skipped.

### `highlightSegments(text, keywords, options?)`

Pure helper (no store, no hook rules) that splits `text` into
`readonly HighlightSegment[]` — `{ text, matched }` runs, with adjacent
unmatched runs merged so separators stick to their surrounding text. Matching
is case-insensitive by default (`{ caseInsensitive: false }` for exact);
tokens are Unicode letter/number runs, and `keywords` accepts the
`matchedKeywords`/`usedKeywords` arrays returned by the keyword hooks as-is.

The barrel also re-exports the Kiara TS symbols you usually need next to the
hooks: `createCondition`, `Operator`, `KeywordSearch`,
`NormalizationProfile`, `QueryValidationError`, plus the schema, condition,
and result types (`CompiledSchema`, `Condition`, `FieldName`, `Store`, …).

## Behavior notes and gotchas

- **`CONTAINS_EITHER` matches whole values, not substrings.** On a text field,
  `values: ["apollo"]` matches nothing; `values: ["apollo 13"]` matches the row
  `"Apollo 13"` (case-insensitively). It is "one of these exact values", not
  `LIKE '%…%'`. Substring-style matching is what keyword search is for.
- **Empty conditions return everything** (bounded by `limit`), not nothing —
  see use case 2.
- **Conditions are value-compared.** Serialize-stable inputs (inline literals,
  state objects) are safe; no `useMemo` gymnastics required.
- **Stores rebuild when `rows` changes identity.** Pass a stable reference
  (`useMemo`, state, or module-level constants) unless a rebuild is intended.
- **ESM-only.** The published `@kapoorlabs/kiara-ts` is ESM-only too, so no
  dual-format shims are involved.
- **pnpm strict `node_modules`:** import schema builders (`defineSchema`,
  `textField`, …) directly from `@kapoorlabs/kiara-ts` — it is a direct
  dependency of this package and should be one of yours as well.

## Not wrapped here — use Kiara TS directly

- **Web Workers:** keep indexing and searching off the main thread with
  `BrowserWorkerClient` / `attachBrowserWorkerHost` from Kiara TS
  ([worker quick start](https://github.com/kapoorlabs/kiara-ts#worker-quick-start)).
- **Free-text query interpretation:** `QueryInterpreter` turns text like
  `"brand:apple wireless"` into typed conditions and issues — the building
  block for smart search bars.
- **Decorator schemas:** `@Entity`, `@Text`, `@NumberField` and friends live in
  Kiara TS; pass the resulting schema to `useKiaraStore` as usual.

## License

MIT — see [LICENSE](./LICENSE).
