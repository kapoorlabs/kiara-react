import { useState } from "react";
import {
  Operator,
  defineSchema,
  numberField,
  textField,
  type Condition,
} from "@kapoorlabs/kiara-ts";
import {
  highlightSegments,
  useKiaraFacets,
  useKiaraPagination,
  useKiaraQueryParam,
  useKiaraSearchBox,
  useKiaraStore,
} from "@kapoorlabs/kiara-react";
import { MOVIES, type Movie } from "./movies.js";

type MovieWithDecade = Movie & { decade: string };

const decadeOf = (year: number): string => `${Math.floor(year / 10) * 10}s`;

// The demo indexes a "decade" facet derived from `year`, so the raw movie
// data needs no changes.
const MOVIES_WITH_DECADE: MovieWithDecade[] = MOVIES.map((movie) => ({
  ...movie,
  decade: decadeOf(movie.year),
}));

const movieSchema = defineSchema<MovieWithDecade>([
  // `oneEditAway` opts the field's dictionary into kiara-ts typo correction.
  textField("title", { caseInsensitive: true, oneEditAway: true }),
  numberField("year"),
  textField("decade"),
]);

function applyCorrection(query: string, wrong: string, right: string): string {
  const replaced = query.replace(wrong, right);
  return replaced === query ? `${query} ${right}`.trim() : replaced;
}

export function App() {
  // The query and the decade filter live in the URL: /?q=apolo+13&decade=1990s
  // is shareable, survives a reload, and the browser's back button undoes it.
  const [query, setQuery] = useKiaraQueryParam("q");
  const [decadesParam, setDecadesParam] = useKiaraQueryParam("decade");
  const [page, setPage] = useState(1);
  const store = useKiaraStore(movieSchema, MOVIES_WITH_DECADE);

  const selectedDecades = decadesParam.length > 0 ? decadesParam.split(",") : [];
  const conditions: Condition<MovieWithDecade>[] =
    selectedDecades.length === 0
      ? []
      : [{ field: "decade", operator: Operator.EQUAL, values: selectedDecades }];

  const box = useKiaraSearchBox(store, query, {
    suggestField: "title",
    suggestionLimit: 6,
    conditions,
  });

  // Unfiltered counts: the chips' own dimension is the only structured filter.
  const { facets } = useKiaraFacets(store, "decade");

  const pagination = useKiaraPagination(box.results, { page, pageSize: 6 });

  // A new search resets to the first page (adjust-state-during-render pattern).
  const searchKey = `${box.query}\u0000${decadesParam}`;
  const [prevSearchKey, setPrevSearchKey] = useState(searchKey);
  if (prevSearchKey !== searchKey) {
    setPrevSearchKey(searchKey);
    setPage(1);
  }

  const corrections = Object.entries(box.correctedKeywords);

  const toggleDecade = (decade: string): void => {
    const next = selectedDecades.includes(decade)
      ? selectedDecades.filter((value) => value !== decade)
      : [...selectedDecades, decade].sort();
    setDecadesParam(next.join(","));
  };

  return (
    <main className="shell">
      <header className="header">
        <p className="eyebrow">@kapoorlabs/kiara-react example</p>
        <h1>Movie search</h1>
        <p className="subtitle">
          One hook — <code>useKiaraSearchBox</code> — powers the typo-tolerant search, the
          suggestion list, and the “did you mean” chips. The query lives in the URL
          (<code>useKiaraQueryParam</code>), decade chips come from <code>useKiaraFacets</code>,
          and <code>useKiaraPagination</code> plus <code>highlightSegments</code> finish the page.
        </p>
      </header>

      <section className="controls" aria-label="Search controls">
        <div className="search-row">
          <input
            className="search-input"
            type="search"
            placeholder="Try “apollo 13”, “matric”, or “dune”…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Search movies"
            autoComplete="off"
          />
          {box.isSearching && <span className="searching">Searching…</span>}
        </div>

        <div className="filter-row">
          <span className="filter-label" id="decade-filter-label">
            Decade
          </span>
          <div className="facet-chips" role="group" aria-labelledby="decade-filter-label">
            {facets.map((facet) => {
              const selected = selectedDecades.includes(facet.value);
              return (
                <button
                  key={facet.value}
                  type="button"
                  className={selected ? "facet-chip selected" : "facet-chip"}
                  aria-pressed={selected}
                  onClick={() => toggleDecade(facet.value)}
                >
                  {facet.value}
                  <span className="facet-count">{facet.count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {box.suggestions.length > 0 && (
          <ul className="suggestions" aria-label="Suggestions">
            {box.suggestions.map((suggestion) => (
              <li key={suggestion}>
                <button type="button" onClick={() => setQuery(suggestion)}>
                  {suggestion}
                </button>
              </li>
            ))}
          </ul>
        )}

        {corrections.length > 0 && (
          <p className="corrections">
            Did you mean{" "}
            {corrections.map(([wrong, right], index) => (
              <span key={wrong}>
                {index > 0 && ", "}
                <button
                  type="button"
                  className="correction-chip"
                  onClick={() => setQuery(applyCorrection(query, wrong, right))}
                >
                  {right}
                </button>
              </span>
            ))}
            ?
          </p>
        )}

        {box.error && (
          <p role="alert" className="error">
            Invalid filter: {box.error.message}
          </p>
        )}
      </section>

      <section aria-label="Results">
        <h2 className="result-count">
          {box.results.length} {box.results.length === 1 ? "movie" : "movies"}
          {query.trim().length > 0 && (
            <span className="result-query"> for “{box.query}”</span>
          )}
        </h2>
        <ul className="results">
          {pagination.rows.map((movie) => (
            <li key={movie.title} className="result-card">
              <span className="result-title">
                {highlightSegments(movie.title, box.usedKeywords).map((segment, index) =>
                  segment.matched ? (
                    <mark key={index}>{segment.text}</mark>
                  ) : (
                    <span key={index}>{segment.text}</span>
                  ),
                )}
              </span>
              <span className="result-year">{movie.year}</span>
            </li>
          ))}
        </ul>
        {box.results.length === 0 && box.error === null && (
          <p className="empty">No movies match — clear the query or drop the decade filters.</p>
        )}
        {pagination.totalPages > 1 && (
          <nav className="pagination" aria-label="Result pages">
            <button
              type="button"
              disabled={!pagination.hasPrevious}
              onClick={() => setPage(pagination.page - 1)}
            >
              ← Prev
            </button>
            <span>
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <button
              type="button"
              disabled={!pagination.hasNext}
              onClick={() => setPage(pagination.page + 1)}
            >
              Next →
            </button>
          </nav>
        )}
      </section>

      <footer className="footer">
        <a href="https://github.com/kapoorlabs/kiara-react" target="_blank" rel="noreferrer">
          kiara-react on GitHub
        </a>
        <span aria-hidden>·</span>
        <a
          href="https://github.com/kapoorlabs/kiara-react/tree/main/examples/movie-search"
          target="_blank"
          rel="noreferrer"
        >
          View this example’s source
        </a>
      </footer>
    </main>
  );
}
