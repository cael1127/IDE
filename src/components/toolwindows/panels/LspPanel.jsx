export default function LspPanel({
  lspSessions,
  lspInsights,
  lspStatus,
  lspError,
  onToggleSession,
  onJumpToLine,
}) {
  return (
    <div className="dock-list">
      <button type="button" className="dock-link-btn" onClick={onToggleSession}>
        {lspSessions.length ? 'Stop LSP' : 'Start LSP'}
      </button>
      <div>Status: {lspStatus}</div>
      {lspError ? <div className="stream-stderr">{lspError}</div> : null}
      {lspSessions.length
        ? lspSessions.map((session) => (
            <div key={session.id}>
              {session.command} ({session.id})
            </div>
          ))
        : 'No active LSP sessions'}
      <div className="dock-section">
        <strong>Diagnostics ({lspInsights.diagnostics.length})</strong>
        {lspInsights.diagnostics.map((diag, idx) => (
          <button
            key={`diag-${idx}`}
            type="button"
            className="dock-link-btn"
            onClick={() => onJumpToLine(diag.line)}
          >
            L{diag.line}:{diag.column} [{diag.severity}] {diag.message}
          </button>
        ))}
      </div>
      <div className="dock-section">
        <strong>Symbols ({lspInsights.symbols.length})</strong>
        {lspInsights.symbols.map((symbol, idx) => (
          <button
            key={`sym-${idx}`}
            type="button"
            className="dock-link-btn"
            onClick={() => onJumpToLine(symbol.line)}
          >
            {symbol.kind} {symbol.name} (L{symbol.line})
          </button>
        ))}
      </div>
    </div>
  )
}
