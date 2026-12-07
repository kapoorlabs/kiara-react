# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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