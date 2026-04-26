import { useState } from 'react'

export default function SearchPanel({ onSearch, results, onOpenResult }) {
  const [query, setQuery] = useState('')
  const [replacement, setReplacement] = useState('')
  const [replaceResult, setReplaceResult] = useState('')

  return (
    <section className="search-panel">
      <div className="search-row">
        <input
          value={query}
          placeholder="Search in workspace..."
          onChange={(event) => setQuery(event.target.value)}
        />
        <button type="button" onClick={() => onSearch(query)}>
          Search
        </button>
      </div>
      <div className="search-row">
        <input
          value={replacement}
          placeholder="Replace with..."
          onChange={(event) => setReplacement(event.target.value)}
        />
        <button
          type="button"
          onClick={async () => {
            const outcome = await onSearch(query, replacement, true)
            if (outcome) {
              setReplaceResult(
                `Updated ${outcome.files_changed} files with ${outcome.replacements} replacements`,
              )
            }
          }}
        >
          Replace All
        </button>
      </div>
      {!!replaceResult && <div className="search-replace-result">{replaceResult}</div>}
      <div className="search-results">
        {results.map((hit) => (
          <button
            type="button"
            className="search-result"
            key={`${hit.path}:${hit.line}`}
            onClick={() => onOpenResult(hit)}
          >
            <strong>
              {hit.path}:{hit.line}
            </strong>
            <span>{hit.preview}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
