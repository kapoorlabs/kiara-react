import { StrictMode } from "react";
import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  Operator,
  Store,
  createCondition,
  defineSchema,
  numberField,
  textField,
  type CompiledSchema,
} from "@kapoorlabs/kiara-ts";
import {
  useKiaraProjection,
  useKiaraSearch,
  useKiaraStore,
  useKiaraSuggestions,
  useKeywordSearch,
} from "../src/index.js";

interface Movie {
  title: string;
  year: number;
}

const MOVIE_SCHEMA: CompiledSchema<Movie> = defineSchema<Movie>([
  textField("title", { caseInsensitive: true }),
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

describe("useKiaraStore", () => {
  it("returns a prepared store that answers structured searches", () => {
    const { result } = renderHook(() => useKiaraStore(MOVIE_SCHEMA, MOVIES));
    const rows = result.current.search([
      createCondition({
        field: "title",
        operator: Operator.CONTAINS_EITHER,
        values: ["cast away"],
      }),
    ]);
    expect(rows.map((row) => row.title)).toEqual(["Cast Away"]);
  });

  it("memoizes the store across re-renders with stable inputs", () => {
    const { result, rerender } = renderHook(() => useKiaraStore(MOVIE_SCHEMA, MOVIES));
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });

  it("rebuilds the store when rows change", () => {
    const replacement: Movie[] = [{ title: "Toy Story", year: 1995 }];
    const { result, rerender } = renderHook(
      ({ rows }) => useKiaraStore(MOVIE_SCHEMA, rows),
      { initialProps: { rows: MOVIES } },
    );
    const first = result.current;
    rerender({ rows: replacement });
    expect(result.current).not.toBe(first);
    expect(
      result.current.search([
        createCondition({
          field: "title",
          operator: Operator.CONTAINS_EITHER,
          values: ["toy story"],
        }),
      ]).map((row) => row.title),
    ).toEqual(["Toy Story"]);
  });

  it("stays correct under React StrictMode double rendering", () => {
    const { result } = renderHook(() => useKiaraStore(MOVIE_SCHEMA, MOVIES), {
      wrapper: StrictMode,
    });
    expect(
      result.current.search([
        createCondition({
          field: "year",
          operator: Operator.EQUAL,
          values: [1995],
        }),
      ]).map((row) => row.title),
    ).toEqual(["Apollo 13"]);
  });
});

describe("useKiaraSearch", () => {
  it("returns rows for the current conditions and follows condition changes", () => {
    const store = buildStore(MOVIES);
    const { result, rerender } = renderHook(
      ({ title }) =>
        useKiaraSearch(
          store,
          title === null
            ? []
            : [
                createCondition({
                  field: "title",
                  operator: Operator.CONTAINS_EITHER,
                  values: [title],
                }),
              ],
        ),
      { initialProps: { title: "apollo 13" as string | null } },
    );
    expect(result.current.error).toBeNull();
    expect(result.current.results.map((row) => row.title)).toEqual(["Apollo 13"]);

    rerender({ title: "cast away" });
    expect(result.current.results.map((row) => row.title)).toEqual(["Cast Away"]);

    rerender({ title: null });
    // No active filter: the unfiltered base dataset, in store order.
    expect(result.current.results.map((row) => row.title)).toEqual([
      "Cast Away",
      "Apollo 13",
      "Apollo 18",
    ]);
    expect(result.current.error).toBeNull();
  });

  it("respects the limit option", () => {
    const store = buildStore(MOVIES);
    const { result } = renderHook(() =>
      useKiaraSearch(
        store,
        [
          createCondition({
            field: "title",
            operator: Operator.CONTAINS_EITHER,
            values: ["apollo 13", "apollo 18"],
          }),
        ],
        { limit: 1 },
      ),
    );
    expect(result.current.results).toHaveLength(1);
  });

  it("surfaces invalid conditions as an error instead of throwing", () => {
    const store = buildStore(MOVIES);
    const { result } = renderHook(() =>
      useKiaraSearch(store, [
        createCondition({
          // Not a real schema field: cast is required to exercise the
          // runtime validation path for structurally-typed conditions.
          field: "unknownField" as keyof Movie,
          operator: Operator.CONTAINS_EITHER,
          values: ["anything"],
        }),
      ]),
    );
    expect(result.current.results).toEqual([]);
    expect(result.current.error).toBeInstanceOf(Error);
  });

  it("returns empty results for a null store", () => {
    const { result } = renderHook(() => useKiaraSearch<Movie>(null, []));
    expect(result.current.results).toEqual([]);
    expect(result.current.error).toBeNull();
  });
});

describe("useKeywordSearch", () => {
  it("matches rows by dictionary token", () => {
    const store = buildStore(MOVIES);
    const { result } = renderHook(() => useKeywordSearch(store, "cast"));
    expect(result.current.results.map((row) => row.title)).toEqual(["Cast Away"]);
    expect(result.current.matchedKeywords).toEqual(["cast"]);
  });

  it("tolerates unrecognized tokens and matches on the remainder", () => {
    const store = buildStore(MOVIES);
    const { result } = renderHook(() => useKeywordSearch(store, "apolo 13"));
    expect(result.current.results.map((row) => row.title)).toEqual(["Apollo 13"]);
    expect(result.current.matchedKeywords).toContain("13");
  });

  it("supports the minimum-match mode", () => {
    const store = buildStore(MOVIES);
    const { result } = renderHook(() =>
      useKeywordSearch(store, "away", { mode: "minimum" }),
    );
    expect(result.current.results.map((row) => row.title)).toEqual(["Cast Away"]);
  });

  it("returns an empty result for a null store", () => {
    const { result } = renderHook(() => useKeywordSearch(null, "apolo"));
    expect(result.current.results).toEqual([]);
    expect(result.current.matchedKeywords).toEqual([]);
  });
});

describe("useKiaraSearch empty-condition fallback", () => {
  it("returns the unfiltered base dataset when no conditions are given", () => {
    const store = buildStore(MOVIES);
    const { result } = renderHook(() => useKiaraSearch(store, []));
    expect(result.current.results.map((row) => row.title)).toEqual([
      "Cast Away",
      "Apollo 13",
      "Apollo 18",
    ]);
    expect(result.current.error).toBeNull();
  });

  it("bounds the unfiltered fallback with the limit option", () => {
    const store = buildStore(MOVIES);
    const { result } = renderHook(() => useKiaraSearch(store, [], { limit: 2 }));
    expect(result.current.results).toHaveLength(2);
  });
});

describe("useKiaraProjection", () => {
  it("returns only the selected fields of the matching rows", () => {
    const store = buildStore(MOVIES);
    const { result } = renderHook(() =>
      useKiaraProjection(
        store,
        [
          createCondition({
            field: "year",
            operator: Operator.GREATER_THAN_EQUAL,
            values: [2000],
          }),
        ],
        ["title"],
      ),
    );
    expect(result.current.error).toBeNull();
    expect(result.current.results).toEqual([{ title: "Cast Away" }, { title: "Apollo 18" }]);
  });

  it("projects the unfiltered base dataset when no conditions are given", () => {
    const store = buildStore(MOVIES);
    const { result } = renderHook(() => useKiaraProjection(store, [], ["year"]));
    expect(result.current.results).toEqual([{ year: 2000 }, { year: 1995 }, { year: 2011 }]);
  });

  it("surfaces invalid conditions as an error instead of throwing", () => {
    const store = buildStore(MOVIES);
    const { result } = renderHook(() =>
      useKiaraProjection(
        store,
        [
          createCondition({
            field: "unknownField" as keyof Movie,
            operator: Operator.CONTAINS_EITHER,
            values: ["anything"],
          }),
        ],
        ["title"],
      ),
    );
    expect(result.current.results).toEqual([]);
    expect(result.current.error).toBeInstanceOf(Error);
  });

  it("returns empty results for a null store", () => {
    const { result } = renderHook(() => useKiaraProjection<Movie, "title">(null, [], ["title"]));
    expect(result.current.results).toEqual([]);
    expect(result.current.error).toBeNull();
  });
});

describe("useKiaraSuggestions", () => {
  it("returns distinct matching field values sorted alphabetically", () => {
    const store = buildStore(MOVIES);
    const { result } = renderHook(() => useKiaraSuggestions(store, "title", "AP"));
    expect(result.current).toEqual(["Apollo 13", "Apollo 18"]);
  });

  it("respects the limit and case-sensitive matching", () => {
    const store = buildStore(MOVIES);
    const limited = renderHook(() => useKiaraSuggestions(store, "title", "a", { limit: 1 }));
    expect(limited.result.current).toEqual(["Apollo 13"]);

    const sensitive = renderHook(() =>
      useKiaraSuggestions(store, "title", "a", { caseInsensitive: false }),
    );
    expect(sensitive.result.current).toEqual([]);
  });

  it("suggests stringified values for numeric fields", () => {
    const store = buildStore(MOVIES);
    const { result } = renderHook(() => useKiaraSuggestions(store, "year", "20"));
    expect(result.current).toEqual(["2000", "2011"]);
  });

  it("returns no suggestions for a null store or an empty prefix", () => {
    const store = buildStore(MOVIES);
    const nullStore = renderHook(() => useKiaraSuggestions(null, "title", "a"));
    expect(nullStore.result.current).toEqual([]);

    const emptyPrefix = renderHook(() => useKiaraSuggestions(store, "title", ""));
    expect(emptyPrefix.result.current).toEqual([]);
  });
});