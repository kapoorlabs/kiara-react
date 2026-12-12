# kiara-react example: movie search

A complete, runnable demo of [`@kapoorlabs/kiara-react`](https://github.com/kapoorlabs/kiara-react):
one hook, `useKiaraSearchBox`, powers typo-tolerant search, value suggestions,
"did you mean" corrections, and a structured year filter over an in-memory
movie list — no server, no backend.

A hosted version of this exact app is linked from the repository README.

## Run it

```bash
npm install
npm run dev
```

Then open the printed URL (default `http://localhost:5173`).

> The example tracks the latest **published** release of `@kapoorlabs/kiara-react`.
> To run it against a local checkout of the library instead, build the library
> and point the dependency at it:
>
> ```bash
> # from the repository root
> npm run build && npm pack                          # produces kapoorlabs-kiara-react-<version>.tgz
> cd examples/movie-search
> npm install                                        # resolves the published version first
> npm install --no-save ../../kapoorlabs-kiara-react-<version>.tgz
> npm run dev
> ```

## What to try

- Type `apollo 13` — then break it on purpose (`apolo 13`): results still match,
  and a "did you mean" chip appears from `correctedKeywords`.
- Type `ap` — the suggestion list offers movie titles from `suggestField`.
- Type `matric` — the engine corrects toward `matrix` where the dictionary
  allows it.
- Switch the year filter — structured conditions compose with the free-text
  query through the hook's `conditions` option.

## Where the logic lives

Everything interesting is in [`src/App.tsx`](./src/App.tsx) — the whole search
experience is ~15 lines of hook wiring:

```tsx
const store = useKiaraStore(movieSchema, MOVIES);
const box = useKiaraSearchBox(store, query, {
  suggestField: "title",
  suggestionLimit: 6,
  conditions,
});
```