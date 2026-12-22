import { useMemo } from "react";

export interface UseKiaraPaginationOptions {
  /** 1-based page number. Out-of-range values are clamped to the valid range. Defaults to `1`. */
  readonly page?: number;
  /** Rows per page; values below 1 are clamped to `1`. Defaults to `10`. */
  readonly pageSize?: number;
}

export interface UseKiaraPaginationResult<T extends object> {
  /** The rows of the (clamped) current page. */
  readonly rows: readonly T[];
  /** Total number of matched rows across all pages. */
  readonly total: number;
  /** The page actually served, clamped into `[1, totalPages]` — render controls from this, not from the raw `page` option. */
  readonly page: number;
  /** The effective page size after clamping. */
  readonly pageSize: number;
  /** `0` when there are no rows, otherwise `ceil(total / pageSize)`. */
  readonly totalPages: number;
  /** `true` when a next page exists. */
  readonly hasNext: boolean;
  /** `true` when a previous page exists. */
  readonly hasPrevious: boolean;
}

const DEFAULT_PAGE_SIZE = 10;

function normalizePositive(value: number, fallback: number): number {
  if (!Number.isFinite(value)) {
    return fallback;
  }
  return Math.max(1, Math.floor(value));
}

/**
 * Slices an already-computed result set into pages, with the totals and
 * clamping a pagination bar needs — `rows.length`, `totalPages`,
 * `hasNext`/`hasPrevious`, and a `page` clamped into the valid range.
 *
 * It composes with every search hook: pass the **full** result set (omit
 * `limit` on the search hook so nothing is cut off) and render the paged
 * slice. Because the engine has no offset API, paginating a query means
 * materializing all matches first — fine for in-memory data, and exactly what
 * a `store`-and-conditions wrapper would do internally:
 *
 * ```tsx
 * const { results } = useKiaraSearch(store, conditions);
 * const pagination = useKiaraPagination(results, { page, pageSize: 20 });
 * ```
 *
 * The same works for `useKeywordSearch`, `useKiaraProjection`, and
 * `useKiaraSearchBox` results. When the result set shrinks, read the clamped
 * `pagination.page` for the controls instead of the raw `page` option, so a
 * stale high page never renders an empty list.
 */
export function useKiaraPagination<T extends object>(
  rows: readonly T[],
  options: UseKiaraPaginationOptions = {},
): UseKiaraPaginationResult<T> {
  const { page = 1, pageSize = DEFAULT_PAGE_SIZE } = options;
  return useMemo(() => {
    const safePageSize = normalizePositive(pageSize, DEFAULT_PAGE_SIZE);
    const total = rows.length;
    const totalPages = total === 0 ? 0 : Math.ceil(total / safePageSize);
    const requested = normalizePositive(page, 1);
    const currentPage = Math.min(requested, Math.max(1, totalPages));
    const start = (currentPage - 1) * safePageSize;
    return {
      rows: rows.slice(start, start + safePageSize),
      total,
      page: currentPage,
      pageSize: safePageSize,
      totalPages,
      hasNext: currentPage < totalPages,
      hasPrevious: currentPage > 1,
    };
  }, [rows, page, pageSize]);
}