import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useKiaraPagination } from "../src/index.js";

interface Item {
  name: string;
}

const ITEMS: Item[] = [
  { name: "a" },
  { name: "b" },
  { name: "c" },
  { name: "d" },
  { name: "e" },
];

describe("useKiaraPagination", () => {
  it("slices the requested page and reports totals", () => {
    const { result } = renderHook(() => useKiaraPagination(ITEMS, { page: 2, pageSize: 2 }));
    expect(result.current.rows.map((item) => item.name)).toEqual(["c", "d"]);
    expect(result.current.total).toBe(5);
    expect(result.current.totalPages).toBe(3);
    expect(result.current.page).toBe(2);
    expect(result.current.pageSize).toBe(2);
    expect(result.current.hasNext).toBe(true);
    expect(result.current.hasPrevious).toBe(true);
  });

  it("defaults to page 1 and a page size of 10", () => {
    const { result } = renderHook(() => useKiaraPagination(ITEMS));
    expect(result.current.rows).toHaveLength(5);
    expect(result.current.page).toBe(1);
    expect(result.current.pageSize).toBe(10);
    expect(result.current.hasNext).toBe(false);
    expect(result.current.hasPrevious).toBe(false);
  });

  it("clamps an out-of-range page to the last valid page", () => {
    const { result } = renderHook(() => useKiaraPagination(ITEMS, { page: 99, pageSize: 2 }));
    expect(result.current.page).toBe(3);
    expect(result.current.rows.map((item) => item.name)).toEqual(["e"]);
    expect(result.current.hasNext).toBe(false);
    expect(result.current.hasPrevious).toBe(true);
  });

  it("clamps a page below one to the first page", () => {
    const { result } = renderHook(() => useKiaraPagination(ITEMS, { page: -3, pageSize: 2 }));
    expect(result.current.page).toBe(1);
    expect(result.current.rows.map((item) => item.name)).toEqual(["a", "b"]);
  });

  it("handles an empty result set without dividing by zero", () => {
    const { result } = renderHook(() => useKiaraPagination<Item>([], { page: 4, pageSize: 2 }));
    expect(result.current.rows).toEqual([]);
    expect(result.current.total).toBe(0);
    expect(result.current.totalPages).toBe(0);
    expect(result.current.page).toBe(1);
    expect(result.current.hasNext).toBe(false);
    expect(result.current.hasPrevious).toBe(false);
  });

  it("clamps a non-finite or sub-1 page size to one row per page", () => {
    const nan = renderHook(() => useKiaraPagination(ITEMS, { page: 1, pageSize: Number.NaN }))
      .result.current;
    expect(nan.pageSize).toBe(10);

    const zero = renderHook(() => useKiaraPagination(ITEMS, { page: 2, pageSize: 0 })).result.current;
    expect(zero.pageSize).toBe(1);
    expect(zero.rows.map((item) => item.name)).toEqual(["b"]);
  });

  it("keeps the result stable across re-renders with the same inputs", () => {
    const { result, rerender } = renderHook(
      ({ rows, page }) => useKiaraPagination(rows, { page, pageSize: 2 }),
      { initialProps: { rows: ITEMS, page: 1 } },
    );
    const first = result.current;
    rerender({ rows: ITEMS, page: 1 });
    expect(result.current).toBe(first);
  });
});