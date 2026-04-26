export default function RunPanel({ execution, statusText }) {
  if (!execution) {
    return <div className="dock-list">No run session yet. {statusText}</div>
  }
  return (
    <div className="dock-list">
      <div>Mode: {execution.mode}</div>
      <div>Run at: {new Date(execution.timestamp).toLocaleTimeString()}</div>
      <div className="terminal-output">
        {String(execution.result.output || '').split('\n').map((line, idx) => (
          <div key={`run-${idx}`}>{line}</div>
        ))}
      </div>
    </div>
  )
}
