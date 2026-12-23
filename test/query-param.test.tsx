import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useKiaraQueryParam } from "../src/index.js";

function setUrl(query: string): void {
  window.history.replaceState(null, "", `/${query}`);
}

describe("useKiaraQueryParam", () => {
  beforeEach(() => {
    setUrl("");
  });

  it("reads the initial value from the URL", () => {
    setUrl("?q=apolo+13");
    const { result } = renderHook(() => useKiaraQueryParam("q"));
    expect(result.current[0]).toBe("apolo 13");
  });

  it("falls back to the default when the parameter is absent", () => {
    const { result } = renderHook(() => useKiaraQueryParam("q", "fallback"));
    expect(result.current[0]).toBe("fallback");
  });

  it("writes the value to the URL without touching other parameters", () => {
    setUrl("?sort=year");
    const { result } = renderHook(() => useKiaraQueryParam("q"));
    act(() => result.current[1]("matrix"));
    expect(result.current[0]).toBe("matrix");
    expect(window.location.search).toBe("?sort=year&q=matrix");
  });

  it("removes the parameter when the value returns to the default", () => {
    setUrl("?q=matrix&sort=year");
    const { result } = renderHook(() => useKiaraQueryParam("q"));
    act(() => result.current[1](""));
    expect(window.location.search).toBe("?sort=year");
    expect(result.current[0]).toBe("");
  });

  it("keeps the URL unchanged until a write happens", () => {
    setUrl("?sort=year");
    renderHook(() => useKiaraQueryParam("q", ""));
    expect(window.location.search).toBe("?sort=year");
  });

  it("uses pushState when replace is disabled", () => {
    const { result } = renderHook(() => useKiaraQueryParam("q", "", { replace: false }));
    const lengthBefore = window.history.length;
    act(() => result.current[1]("matrix"));
    act(() => result.current[1]("matrix 2"));
    expect(window.location.search).toBe("?q=matrix+2");
    expect(window.history.length).toBeGreaterThan(lengthBefore);
  });

  it("re-reads the URL on popstate so back/forward navigation stays in sync", () => {
    const { result } = renderHook(() => useKiaraQueryParam("q"));
    act(() => result.current[1]("matrix"));
    expect(result.current[0]).toBe("matrix");

    setUrl("?q=apollo");
    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(result.current[0]).toBe("apollo");
  });
});