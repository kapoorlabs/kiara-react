# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- `useKiaraFacets(store, field, conditions?, options?)` — per-value counts for
  filter sidebars and chips: the distinct values of a schema field with how
  many rows match the given conditions, sorted and limited for direct
  rendering. Invalid conditions surface as `error` instead of throwing.
- `useKiaraPagination(rows, options?)` — slices an already-computed result set
  into pages with `total`, `totalPages`, and `hasNext`/`hasPrevious`; the
  returned `page` is clamped into the valid range so controls never point at
  an empty page. Composes with every search hook.
- `useKiaraQueryParam(name, defaultValue?, options?)` — keeps one URL search
  parameter in sync with UI state, making searches shareable and
  back-button friendly; `replaceState` by default, SSR-safe.
- `highlightSegments(text, keywords, options?)` — splits text into matched /
  unmatched runs for `<mark>` rendering of keyword hits; case-insensitive by
  default and ready to pair with `useKiaraSearchBox`'s `usedKeywords`.
- The movie-search demo now showcases all of the above: the query and decade
  filter live in the URL, facet chips replaced the year dropdown, and results
  are paginated with matched title tokens highlighted.

## [0.3.0] - 2026-12-12

### Added

- `useKiaraSearchBox` — the one-call search box hook: composes keyword search
  (typo tolerance), structured conditions, and field suggestions for a text
  input. Returns `{ results, error, correctedKeywords, matchedKeywords,
  usedKeywords, truncated, suggestions, isSearching }`; updates are deferred
  with `useDeferredValue` (no debounce timers, SSR-safe), invalid queries
  surface as an `error` value, and an empty query falls back to the structured
  search so filter-only UIs keep working.
- Runnable demo app — `examples/movie-search/` is a complete Vite +
  TypeScript search UI (typo correction chips, suggestions, year filter)
  built with `useKiaraSearchBox`, deployed to GitHub Pages on pushes to
  `main` (`.github/workflows/deploy-demo.yml`).
- `example` CI job builds the demo against the packed library tarball, so
  pull requests catch example breakage.
- Community kit — `CONTRIBUTING.md`, GitHub issue templates (bug report,
  feature request), and links to engine issues/discussions.

### Changed

- `useKiaraSuggestions` extracted its scan into the exported
  `collectFieldSuggestions` helper (reused by `useKiaraSearchBox`); the hook
  is now a thin memo wrapper with identical behavior.
- README adds a "Which hook do I need?" decision table, a live demo link, a
  "Search box in one call" quick start, the `useKiaraSearchBox` API reference,
  and documents that typo correction requires `oneEditAway: true` /
  `predictable: true` on the schema field.

## [0.2.0] - 2026-12-07

### Added

- `useKiaraProjection` — structured search returning only the selected fields
  of each row (wraps `Store.searchProjection`).
- `useKiaraSuggestions` — distinct, prefix-matched values of a schema field,
  for filter dropdowns and type-ahead inputs.
- `QueryValidationError` (value) and `FieldName` (type) re-exported from the
  barrel, so UI code can branch on errors and type field names.

### Changed

- `useKiaraSearch` and `useKiaraProjection` treat an empty condition list as
  "no filter active" and return the unfiltered base dataset (bounded by
  `limit`) instead of no rows. Kiara TS itself rejects empty condition lists
  with `QUERY_EMPTY_CONDITIONS`; the hooks absorb that rule so an inactive
  filter UI still shows data.
- README rewritten around end-to-end use cases and the exact behavior each
  hook delivers.

## [0.1.1] - 2026-12-07

### Changed

- Release pipeline now publishes via OIDC trusted publishing (no npm token);
  provenance attestations are generated automatically by CI.

## [0.1.0] - 2026-12-07

### Added

- `useKiaraStore` — memoized, prepared kiara-ts `Store` from a schema and rows.
- `useKiaraSearch` — structured search hook returning `{ results, error }`,
  with invalid conditions surfaced as state instead of render-time throws.
- `useKeywordSearch` — keyword search hook with best/minimum match modes and
  kiara-ts typo tolerance.
- Barrel re-exports of the common kiara-ts symbols (`createCondition`,
  `Operator`, `KeywordSearch`) and result types.