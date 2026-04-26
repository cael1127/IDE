export default function DebugPanel({
  debugState,
  dapAdapters = [],
  dapOutput = [],
  onStart,
  onStep,
  onContinue,
  onStop,
  onAddBreakpoint,
  onAddWatch,
  onDapStart,
  onDapStop,
  onDapInitialize,
}) {
  return (
    <div className="dock-list">
      <div className="dock-section">
        <strong>Controls</strong>
        <div className="debug-control-row">
          <button type="button" className="dock-link-btn" onClick={onStart}>
            Start
          </button>
          <button type="button" className="dock-link-btn" onClick={onStep}>
            Step
          </button>
          <button type="button" className="dock-link-btn" onClick={onContinue}>
            Continue
          </button>
          <button type="button" className="dock-link-btn" onClick={onStop}>
            Stop
          </button>
        </div>
      </div>
      <div>Mode: {debugState.mode}</div>
      <div>Current line: {debugState.currentLine}</div>
      <div>Breakpoints: {debugState.breakpoints.join(', ') || 'None'}</div>
      <div>Watches: {debugState.watches.join(', ') || 'None'}</div>
      <div className="debug-control-row">
        <button type="button" className="dock-link-btn" onClick={onAddBreakpoint}>
          Add Breakpoint at Cursor
        </button>
        <button type="button" className="dock-link-btn" onClick={onAddWatch}>
          Add Watch
        </button>
      </div>
      <div className="dock-section">
        <strong>Call Stack</strong>
        {debugState.callStack.length ? (
          debugState.callStack.map((entry, idx) => <div key={`stack-${idx}`}>{entry}</div>)
        ) : (
          <div>No call stack</div>
        )}
      </div>
      <div className="dock-section">
        <strong>DAP Transport</strong>
        <div className="debug-control-row">
          <button type="button" className="dock-link-btn" onClick={onDapStart}>
            Start Adapter
          </button>
          {!!dapAdapters[0] && (
            <>
              <button
                type="button"
                className="dock-link-btn"
                onClick={() => onDapInitialize?.(dapAdapters[0].id)}
              >
                Send Initialize
              </button>
              <button
                type="button"
                className="dock-link-btn"
                onClick={() => onDapStop?.(dapAdapters[0].id)}
              >
                Stop Adapter
              </button>
            </>
          )}
        </div>
        <div>Active adapters: {dapAdapters.length}</div>
        <pre className="dock-diff">
          {dapOutput.length
            ? dapOutput
                .slice(-30)
                .map((line) => `[${line.stream}] ${line.text}`)
                .join('\n')
            : 'No adapter output yet.'}
        </pre>
      </div>
    </div>
  )
}
