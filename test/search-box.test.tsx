import { StrictMode, useState } from "react";
import { render, renderHook, waitFor } from "@testing-library/react";
import { expect, it, describe } from "vitest";
import {
  KeywordSearch,
  Operator,
  QueryValidationError,
  Store,
  defineSchema,
  numberField,
  textField,
  type CompiledSchema,
  type Condition,
} from "@kapoorlabs/kiara-ts";
import { useKiaraSearchBox, useKiaraStore } from "../src/index.js";

interface Movie {
  title: string;
  year: number;
}

const MOVIE_SCHEMA: CompiledSchema<Movie> = defineSchema<Movie>([
  textField("title", { caseInsensitive: true, oneEditAway: true }),
  numberField("year"),
]);

const MOVIES: Movie[] = [
  { title: "Cast Away", year: 2000 },
  { title: "Apollo 13", year: 1995 },
  { title: "Apollo 18", year: 2011 },
];

function buildStore(rows: readonly Movie[]): Store<Movie> {
  const store = new Store(MOVIE_SCHEMA);
  store.loadRows(rows);
  store.prepare();
  return store;
}

describe("useKiaraSearchBox", () => {
  it("returns the unfiltered base dataset for an empty query", () => {
    const store = buildStore(MOVIES);
    const { result } = renderHook(() => useKiaraSearchBox(store, ""));
    expect(result.current.error).toBeNull();
    expect(result.current.results.map((row) => row.title)).toEqual([
      "Cast Away",
      "Apollo 13",
      "Apollo 18",
    ]);
    expect(result.current.isSearching).toBe(false);
  });

  it("bounds the empty-query base dataset by limit", () => {
    const store = buildStore(MOVIES);
    const { result } = renderHook(() => useKiaraSearchBox(store, "", { limit: 2 }));
    expect(result.current.results).toHaveLength(2);
    expect(result.current.truncated).toBe(false);
  });

  it("runs typo-tolerant keyword search once the query is non-empty", async () => {
    const store = buildStore(MOVIES);
    const { result, rerender } = renderHook(
      ({ query }) => useKiaraSearchBox(store, query),
      { initialProps: { query: "" } },
    );
    rerender({ query: "apolo 13" });
    await waitFor(() => {
      expect(result.current.results.map((row) => row.title)).toEqual(["Apollo 13"]);
    });
    expect(result.current.error).toBeNull();
    expect(result.current.matchedKeywords).toContain("13");
  });

  it("reports token corrections through correctedKeywords", async () => {
    const store = buildStore(MOVIES);
    const { result, rerender } = renderHook(
      ({ query }) => useKiaraSearchBox(store, query),
      { initialProps: { query: "" } },
    );
    rerender({ query: "matric" });
    await waitFor(() => {
      expect(result.current.results.map((row) => row.title)).toEqual([]);
    });
    rerender({ query: "apolo 13" });
    await waitFor(() => {
      expect(result.current.results.map((row) => row.title)).toEqual(["Apollo 13"]);
    });
    expect(result.current.correctedKeywords).toEqual({ apolo: "apollo" });
  });

  it("surfaces structured conditions alongside the keyword query", async () => {
    const store = buildStore(MOVIES);
    const conditions: Condition<Movie>[] = [
      { field: "year", operator: Operator.GREATER_THAN_EQUAL, values: [2010] },
    ];
    const { result, rerender } = renderHook(
      ({ query }) => useKiaraSearchBox(store, query, { conditions }),
      { initialProps: { query: "" } },
    );
    // Empty query + conditions: structured filtering only.
    expect(result.current.results.map((row) => row.title)).toEqual(["Apollo 18"]);
    rerender({ query: "apollo" });
    await waitFor(() => {
      expect(result.current.results.map((row) => row.title)).toEqual(["Apollo 18"]);
    });
  });

  it("returns suggestions for the suggestField and honors suggestionLimit", async () => {
    const store = buildStore(MOVIES);
    const { result, rerender } = renderHook(
      ({ query }) =>
        useKiaraSearchBox(store, query, { suggestField: "title", suggestionLimit: 1 }),
      { initialProps: { query: "" } },
    );
    expect(result.current.suggestions).toEqual([]);
    rerender({ query: "ap" });
    await waitFor(() => {
      expect(result.current.suggestions).toEqual(["Apollo 13"]);
    });
  });

  it("returns no suggestions when suggestField is omitted", async () => {
    const store = buildStore(MOVIES);
    const { result, rerender } = renderHook(
      ({ query }) => useKiaraSearchBox(store, query),
      { initialProps: { query: "" } },
    );
    rerender({ query: "apollo" });
    await waitFor(() => {
      expect(result.current.results.length).toBeGreaterThan(0);
    });
    expect(result.current.suggestions).toEqual([]);
  });

  it("surfaces invalid conditions as an error value instead of throwing", () => {
    const store = buildStore(MOVIES);
    const invalid = [
      { field: "director", operator: Operator.EQUAL, values: ["x"] },
    ] as never;
    const { result } = renderHook(() =>
      useKiaraSearchBox(store, "", { conditions: invalid }),
    );
    expect(result.current.error).toBeInstanceOf(QueryValidationError);
    expect(result.current.results).toEqual([]);
  });

  it("surfaces unknown keyword-search fields as an error value", async () => {
    const store = buildStore(MOVIES);
    const { result, rerender } = renderHook(
      ({ query }) => useKiaraSearchBox(store, query, { fields: ["unknown" as never] }),
      { initialProps: { query: "" } },
    );
    expect(result.current.error).toBeNull();
    rerender({ query: "apollo" });
    await waitFor(() => {
      expect(result.current.error).toBeInstanceOf(QueryValidationError);
    });
    expect(result.current.results).toEqual([]);
  });

  it("returns empty results and suggestions for a null store", () => {
    const { result } = renderHook(() =>
      useKiaraSearchBox<Movie>(null, "apollo", { suggestField: "title" }),
    );
    expect(result.current.results).toEqual([]);
    expect(result.current.suggestions).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it("supports minimum-match mode", async () => {
    const store = buildStore(MOVIES);
    const engine = new KeywordSearch(store);
    const expected = engine.minimumMatch("apollo").results.map((row) => row.title);
    const { result, rerender } = renderHook(
      ({ query }) => useKiaraSearchBox(store, query, { mode: "minimum" }),
      { initialProps: { query: "" } },
    );
    rerender({ query: "apollo" });
    await waitFor(() => {
      expect(result.current.results.map((row) => row.title)).toEqual(expected);
    });
    expect(expected.length).toBeGreaterThan(0);
  });

  it("keeps results and query in sync inside a React component", async () => {
    const store = buildStore(MOVIES);
    function SearchList() {
      const [query, setQuery] = useState("");
      const box = useKiaraSearchBox(store, query, { suggestField: "title" });
      return (
        <>
          <input
            aria-label="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <ul>
            {box.results.map((movie) => (
              <li key={movie.title}>{movie.title}</li>
            ))}
          </ul>
        </>
      );
    }
    const view = render(<SearchList />);
    const input = view.container.querySelector("input")!;
    input.focus();
    // Typing through the DOM keeps the controlled input and the hook in sync.
    const setValue = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      "value",
    )!.set!;
    setValue.call(input, "cast");
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await waitFor(() => {
      expect(view.container.textContent).toContain("Cast Away");
    });
  });

  it("stays correct under React StrictMode double rendering", () => {
    const store = buildStore(MOVIES);
    const { result } = renderHook(() => useKiaraSearchBox(store, "apollo"), {
      wrapper: StrictMode,
    });
    expect(result.current.error).toBeNull();
    expect(result.current.results.length).toBeGreaterThan(0);
  });

  it("works with a store built by useKiaraStore", async () => {
    const { result } = renderHook(() => ({
      store: useKiaraStore(MOVIE_SCHEMA, MOVIES),
    }));
    const { result: box, rerender } = renderHook(
      ({ query }) => useKiaraSearchBox(result.current.store, query),
      { initialProps: { query: "" } },
    );
    rerender({ query: "cast" });
    await waitFor(() => {
      expect(box.current.results.map((row) => row.title)).toEqual(["Cast Away"]);
    });
  });
});