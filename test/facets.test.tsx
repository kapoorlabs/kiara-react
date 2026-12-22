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
  type Condition,
} from "@kapoorlabs/kiara-ts";
import { useKiaraFacets } from "../src/index.js";

interface Movie {
  title: string;
  year: number;
}

const MOVIE_SCHEMA: CompiledSchema<Movie> = defineSchema<Movie>([
  textField("title", { caseInsensitive: true }),
  numberField("year"),
]);

const MOVIES: Movie[] = [
  { title: "Apollo 13", year: 1995 },
  { title: "Apollo 18", year: 2011 },
  { title: "Cast Away", year: 2000 },
  { title: "Toy Story", year: 1995 },
];

function buildStore(rows: readonly Movie[]): Store<Movie> {
  const store = new Store(MOVIE_SCHEMA);
  store.loadRows(rows);
  store.prepare();
  return store;
}

describe("useKiaraFacets", () => {
  it("counts distinct values over the base dataset when no conditions are given", () => {
    const store = buildStore(MOVIES);
    const { result } = renderHook(() => useKiaraFacets(store, "year"));
    expect(result.current.error).toBeNull();
    expect(result.current.facets).toEqual([
      { value: "1995", count: 2 },
      { value: "2000", count: 1 },
      { value: "2011", count: 1 },
    ]);
  });

  it("counts only rows matching the given conditions", () => {
    const store = buildStore(MOVIES);
    const conditions: readonly Condition<Movie>[] = [
      createCondition({ field: "year", operator: Operator.GREATER_THAN_EQUAL, values: [2000] }),
    ];
    const { result } = renderHook(() => useKiaraFacets(store, "year", conditions));
    expect(result.current.error).toBeNull();
    expect(result.current.facets).toEqual([
      { value: "2000", count: 1 },
      { value: "2011", count: 1 },
    ]);
  });

  it("sorts by count desc with alphabetical tie-break, or alphabetically for sortBy value", () => {
    const store = buildStore(MOVIES);
    const byCount = renderHook(() => useKiaraFacets(store, "year")).result.current.facets;
    expect(byCount.map((facet) => facet.value)).toEqual(["1995", "2000", "2011"]);

    const byValue = renderHook(() =>
      useKiaraFacets(store, "year", [], { sortBy: "value" }),
    ).result.current.facets;
    expect(byValue.map((facet) => facet.value)).toEqual(["1995", "2000", "2011"]);
  });

  it("stringifies values so text and numeric fields share the same hook", () => {
    const store = buildStore(MOVIES);
    const { result } = renderHook(() => useKiaraFacets(store, "title", [], { sortBy: "value" }));
    expect(result.current.facets.every((facet) => typeof facet.value === "string")).toBe(true);
    expect(result.current.facets.map((facet) => facet.value)[0]).toBe("Apollo 13");
  });

  it("caps facets to the limit after sorting", () => {
    const store = buildStore(MOVIES);
    const { result } = renderHook(() => useKiaraFacets(store, "year", [], { limit: 2 }));
    expect(result.current.facets.map((facet) => facet.value)).toEqual(["1995", "2000"]);
  });

  it("surfaces invalid conditions as an error instead of throwing", () => {
    const store = buildStore(MOVIES);
    const { result } = renderHook(() =>
      useKiaraFacets(store, "year", [
        createCondition({
          // Not a real schema field: cast is required to exercise the
          // runtime validation path for structurally-typed conditions.
          field: "unknownField" as keyof Movie,
          operator: Operator.CONTAINS_EITHER,
          values: ["x"],
        }),
      ]),
    );
    expect(result.current.error).not.toBeNull();
    expect(result.current.facets).toEqual([]);
  });

  it("returns no facets for a null store", () => {
    const { result } = renderHook(() => useKiaraFacets<Movie>(null, "year"));
    expect(result.current.facets).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it("memoizes on serialized conditions, so rebuilt condition arrays keep the result stable", () => {
    const store = buildStore(MOVIES);
    const baseConditions: readonly Condition<Movie>[] = [
      createCondition({ field: "year", operator: Operator.GREATER_THAN_EQUAL, values: [2000] }),
    ];
    const { result, rerender } = renderHook(
      ({ conditions }) => useKiaraFacets(store, "year", conditions),
      { initialProps: { conditions: baseConditions } },
    );
    const first = result.current;
    const rebuiltConditions: readonly Condition<Movie>[] = [
      createCondition({ field: "year", operator: Operator.GREATER_THAN_EQUAL, values: [2000] }),
    ];
    rerender({ conditions: rebuiltConditions });
    expect(result.current).toBe(first);
  });
});