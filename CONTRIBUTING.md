# Contributing to kiara-react

Thanks for your interest in improving `@kapoorlabs/kiara-react`! This is a
small, focused library: React hooks that bind a prepared
[Kiara TS](https://github.com/kapoorlabs/kiara-ts) `Store` to React components.
Keeping it small is a feature — proposals that grow the API surface need a
strong ease-of-use story.

## Getting started

```bash
git clone https://github.com/kapoorlabs/kiara-react.git
cd kiara-react
npm install
npm run build        # compile src/ to dist/
npm test             # vitest (jsdom)
npm run typecheck    # tsc --noEmit
npm run lint         # eslint
```

The engine itself lives in
[kiara-ts](https://github.com/kapoorlabs/kiara-ts) — engine bugs and query
semantics belong there.

## Trying your changes against the example app

The runnable demo in `examples/movie-search/` is the fastest way to see a
change end-to-end:

```bash
npm run build
cd examples/movie-search
npm pack ../..
# point the dependency at the tarball, then:
node -e "const fs=require('fs');const p=JSON.parse(fs.readFileSync('package.json','utf8'));p.dependencies['@kapoorlabs/kiara-react']='file:./'+require('fs').readdirSync('.').find(f=>f.endsWith('.tgz'));fs.writeFileSync('package.json',JSON.stringify(p,null,2)+'\n')"
npm install
npm run dev
```

Restore `"@kapoorlabs/kiara-react": "^<version>"` in
`examples/movie-search/package.json` before committing.

## Pull requests

1. Open or comment on an issue first if the change is behavioral or adds API —
   small fixes and docs can go straight to a PR.
2. Add or update tests for any behavior change (`test/*.test.tsx`).
3. Run `npm run lint && npm run typecheck && npm test` locally; CI runs the
   same on Node 20 and 22, plus a build of the example app.
4. Update `CHANGELOG.md` under the upcoming version and the README if the
   public API or documented behavior changes.
5. Keep the bundle within the configured `size-limit` budget (`npm run size`).

## Reporting bugs

Use the bug report template. Include the Kiara TS version, a minimal schema +
rows snippet, and the exact hook call — most reports are reproducible in one
file.

## Requesting features

Frame proposals around **user benefit and ease of adoption** — the library's
goal is that a developer gets a working, typo-tolerant search UI in minutes.
Show the hook signature you wish existed.

## Code of conduct

Be kind and assume competence. Maintainers may decline additions that belong in
application code or in Kiara TS itself, with an explanation.