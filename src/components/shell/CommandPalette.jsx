import { useMemo, useState } from 'react'

export default function CommandPalette({ open, onClose, commands }) {
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return commands
    return commands.filter((cmd) => cmd.label.toLowerCase().includes(needle))
  }, [commands, query])

  if (!open) return null

  return (
    <div className="overlay" role="dialog" aria-label="Command palette">
      <div className="palette">
        <input
          autoFocus
          value={query}
          className="palette-input"
          placeholder="Type a command..."
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="palette-results">
          {filtered.map((cmd) => (
            <button
              key={cmd.id}
              type="button"
              className="palette-item"
              onClick={() => {
                cmd.action()
                onClose()
                setQuery('')
              }}
            >
              {cmd.label}
            </button>
          ))}
          {!filtered.length && <div className="palette-empty">No matching commands</div>}
        </div>
        <button type="button" className="palette-close" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  )
}
