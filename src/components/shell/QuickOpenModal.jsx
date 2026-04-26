import { useMemo, useState } from 'react'

export default function QuickOpenModal({ open, files, onClose, onOpen }) {
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return files.slice(0, 120)
    return files
      .filter((file) => file.path.toLowerCase().includes(needle) || file.name.toLowerCase().includes(needle))
      .slice(0, 120)
  }, [files, query])

  if (!open) return null

  return (
    <div className="overlay" role="dialog" aria-label="Quick open">
      <div className="palette">
        <input
          autoFocus
          value={query}
          className="palette-input"
          placeholder="Type file name or path..."
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="palette-results">
          {filtered.map((file) => (
            <button
              key={file.path}
              type="button"
              className="palette-item"
              onClick={() => {
                onOpen(file)
                onClose()
                setQuery('')
              }}
            >
              <strong>{file.name}</strong>
              <span>{file.path}</span>
            </button>
          ))}
          {!filtered.length && <div className="palette-empty">No files match your query</div>}
        </div>
        <button type="button" className="palette-close" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  )
}
