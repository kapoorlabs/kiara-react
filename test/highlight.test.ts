import { describe, expect, it } from "vitest";
import { highlightSegments } from "../src/index.js";

function joined(segments: readonly { text: string }[]): string {
  return segments.map((segment) => segment.text).join("");
}

describe("highlightSegments", () => {
  it("marks keyword tokens and carries separators through unmatched", () => {
    const segments = highlightSegments("The Matrix Reloaded", ["matrix"]);
    expect(segments).toEqual([
      { text: "The ", matched: false },
      { text: "Matrix", matched: true },
      { text: " Reloaded", matched: false },
    ]);
  });

  it("reproduces the input exactly when the segments are joined", () => {
    const text = "Apollo 13 (1995) — dir. Ron Howard";
    const segments = highlightSegments(text, ["apollo", "13"]);
    expect(joined(segments)).toBe(text);
    expect(segments.filter((segment) => segment.matched).map((segment) => segment.text)).toEqual([
      "Apollo",
      "13",
    ]);
  });

  it("matches case-insensitively by default and exactly on request", () => {
    const insensitive = highlightSegments("WIRELESS charger", ["wireless"]);
    expect(insensitive.filter((segment) => segment.matched).map((segment) => segment.text)).toEqual([
      "WIRELESS",
    ]);

    const sensitive = highlightSegments("WIRELESS charger", ["wireless"], {
      caseInsensitive: false,
    });
    expect(sensitive.every((segment) => !segment.matched)).toBe(true);
  });

  it("supports several keywords at once", () => {
    const segments = highlightSegments("wireless charging pad", ["wireless", "pad"]);
    expect(segments.filter((segment) => segment.matched).map((segment) => segment.text)).toEqual([
      "wireless",
      "pad",
    ]);
  });

  it("collapses to one unmatched segment when no keywords are given", () => {
    expect(highlightSegments("The Matrix", [])).toEqual([{ text: "The Matrix", matched: false }]);
  });

  it("returns no segments for empty text", () => {
    expect(highlightSegments("", ["matrix"])).toEqual([]);
  });

  it("ignores empty keywords instead of matching everything", () => {
    const segments = highlightSegments("The Matrix", [""]);
    expect(segments.every((segment) => !segment.matched)).toBe(true);
  });
});