export interface HighlightSegment {
  /** A run of the original text (token or separator). */
  readonly text: string;
  /** `true` when the run is a token found in `keywords`. */
  readonly matched: boolean;
}

export interface HighlightOptions {
  /** Compare tokens case-insensitively. Defaults to `true`. */
  readonly caseInsensitive?: boolean;
}

const TOKEN_PATTERN = /[\p{L}\p{N}]+/gu;

/**
 * Splits text into matched and unmatched runs for `<mark>`-style rendering of
 * keyword-search results — the "why did this match?" feedback layer.
 *
 * Pass the keyword-search diagnostics you already have (`usedKeywords` or
 * `matchedKeywords` from `useKeywordSearch` / `useKiaraSearchBox`); a token
 * counts as matched when it equals one of them:
 *
 * ```tsx
 * {highlightSegments(movie.title, box.usedKeywords).map((segment, index) =>
 *   segment.matched ? <mark key={index}>{segment.text}</mark> : <span key={index}>{segment.text}</span>,
 * )}
 * ```
 *
 * Tokens are runs of letters and digits; separators (spaces, punctuation) are
 * carried through unmatched, so concatenating every segment's `text`
 * reproduces the input exactly. An empty keyword list collapses the text into
 * a single unmatched segment.
 */
export function highlightSegments(
  text: string,
  keywords: readonly string[],
  options: HighlightOptions = {},
): readonly HighlightSegment[] {
  const { caseInsensitive = true } = options;
  if (text.length === 0) {
    return [];
  }
  const wanted = new Set<string>();
  for (const keyword of keywords) {
    if (keyword.length > 0) {
      wanted.add(caseInsensitive ? keyword.toLowerCase() : keyword);
    }
  }
  if (wanted.size === 0) {
    return [{ text, matched: false }];
  }
  const segments: HighlightSegment[] = [];
  // Adjacent unmatched runs merge into one segment so separators stick to
  // their surrounding text instead of fragmenting the output.
  const pushRun = (chunk: string, matched: boolean): void => {
    if (chunk.length === 0) {
      return;
    }
    const last = segments[segments.length - 1];
    if (!matched && last !== undefined && !last.matched) {
      segments[segments.length - 1] = { text: last.text + chunk, matched: false };
      return;
    }
    segments.push({ text: chunk, matched });
  };
  let lastIndex = 0;
  for (const match of text.matchAll(TOKEN_PATTERN)) {
    const start = match.index;
    if (start === undefined) {
      continue;
    }
    const token = match[0] ?? "";
    pushRun(text.slice(lastIndex, start), false);
    const probe = caseInsensitive ? token.toLowerCase() : token;
    pushRun(token, wanted.has(probe));
    lastIndex = start + token.length;
  }
  pushRun(text.slice(lastIndex), false);
  return segments;
}