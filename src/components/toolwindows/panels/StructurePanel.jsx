export default function StructurePanel({ lspInsights, onJumpToLine }) {
  return (
    <div className="dock-list">
      <strong>Structure</strong>
      {lspInsights.symbols.length ? (
        lspInsights.symbols.map((symbol, idx) => (
          <button
            key={`structure-${idx}`}
            type="button"
            className="dock-link-btn"
            onClick={() => onJumpToLine(symbol.line)}
          >
            {symbol.kind} {symbol.name} (L{symbol.line})
          </button>
        ))
      ) : (
        <div>No symbols available</div>
      )}
    </div>
  )
}
