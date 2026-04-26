function formatTime(timestamp) {
  if (!timestamp) {
    return '--:--:--'
  }
  return new Date(timestamp).toLocaleTimeString()
}

export default function OutputConsole({ execution, isRunning }) {
  if (isRunning) {
    return (
      <div className="console-panel">
        <div className="console-line console-muted">running...</div>
      </div>
    )
  }

  if (!execution) {
    return (
      <div className="console-panel">
        <div className="console-line console-muted">
          Press Run to simulate code execution.
        </div>
      </div>
    )
  }

  const lines = execution.result.output.split('\n')
  const hasError = Boolean(execution.result.error)

  return (
    <div className="console-panel">
      <div className="console-meta">Run at {formatTime(execution.timestamp)}</div>
      {lines.map((line, idx) => (
        <div
          key={`console-${idx}`}
          className={`console-line ${hasError ? 'console-error' : 'console-success'}`}
        >
          {line}
        </div>
      ))}
      {execution.result.error && (
        <div className="console-line console-error">{execution.result.error}</div>
      )}
    </div>
  )
}
