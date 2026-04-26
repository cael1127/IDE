function getTypeClass(type) {
  if (type === 'string') return 't-string'
  if (type === 'number') return 't-number'
  if (type === 'boolean') return 't-boolean'
  if (type === 'null') return 't-null'
  return 't-object'
}

function numericValue(variable) {
  return typeof variable.value === 'number' ? variable.value : 0
}

export default function MemoryInspector({ execution, isRunning }) {
  if (isRunning) {
    return <div className="panel-empty">Refreshing memory view...</div>
  }

  const vars = execution?.result.variables ?? []
  if (!vars.length) {
    return <div className="panel-empty">No variables captured in this run.</div>
  }

  const max = Math.max(...vars.map(numericValue), 1)

  return (
    <div className="memory-panel">
      <div className="memory-table memory-head">
        <span>Name</span>
        <span>Type</span>
        <span>Value</span>
        <span>Visual bar</span>
      </div>
      {vars.map((variable, idx) => {
        const width = `${Math.min((numericValue(variable) / max) * 100, 100)}%`
        return (
          <div
            className="memory-table memory-row"
            key={`var-${variable.name}`}
            style={{ animationDelay: `${idx * 60}ms` }}
          >
            <span>{variable.name}</span>
            <span className={`type-pill ${getTypeClass(variable.type)}`}>{variable.type}</span>
            <span>{String(variable.value)}</span>
            <span className="bar-wrap">
              <i className="bar-fill" style={{ width }} />
            </span>
          </div>
        )
      })}
    </div>
  )
}
