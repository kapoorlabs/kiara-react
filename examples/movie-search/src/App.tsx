import { useState } from "react";
import {
  defineSchema,
  numberField,
  textField,
  Operator,
  type Condition,
} from "@kapoorlabs/kiara-ts";
import { useKiaraSearchBox, useKiaraStore } from "@kapoorlabs/kiara-react";
import { MOVIES, type Movie } from "./movies.js";

const movieSchema = defineSchema<Movie>([
  // `oneEditAway` opts the field's dictionary into kiara-ts typo correction.
  textField("title", { caseInsensitive: true, oneEditAway: true }),
  numberField("year"),
]);

function applyCorrection(query: string, wrong: string, right: string): string {
  const replaced = query.replace(wrong, right);
  return replaced === query ? `${query} ${right}`.trim() : replaced;
}

export function App() {
  const [query, setQuery] = useState("");
  const [minYear, setMinYear] = useState<number | null>(null);
  const store = useKiaraStore(movieSchema, MOVIES);

  const conditions: Condition<Movie>[] =
    minYear === null
      ? []
      : [{ field: "year", operator: Operator.GREATER_THAN_EQUAL, values: [minYear] }];

  const box = useKiaraSearchBox(store, query, {
    suggestField: "title",
    suggestionLimit: 6,
    conditions,
  });

  const corrections = Object.entries(box.correctedKeywords);

  return (
    <main className="shell">
      <header className="header">
        <p className="eyebrow">@kapoorlabs/kiara-react example</p>
        <h1>Movie search</h1>
        <p className="subtitle">
          One hook — <code>useKiaraSearchBox</code> — powers the typo-tolerant search,
          the suggestion list, the “did you mean” chips, and the year filter below.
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
          <label htmlFor="year-filter">Released</label>
          <select
            id="year-filter"
            value={minYear === null ? "any" : String(minYear)}
            onChange={(event) =>
              setMinYear(event.target.value === "any" ? null : Number(event.target.value))
            }
          >
            <option value="any">Any year</option>
            <option value="2010">2010 and later</option>
            <option value="2000">2000 and later</option>
            <option value="1990">1990 and later</option>
            <option value="1980">1980 and later</option>
          </select>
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
          {box.results.map((movie) => (
            <li key={movie.title} className="result-card">
              <span className="result-title">{movie.title}</span>
              <span className="result-year">{movie.year}</span>
            </li>
          ))}
        </ul>
        {box.results.length === 0 && box.error === null && (
          <p className="empty">No movies match — clear the query or relax the year filter.</p>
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