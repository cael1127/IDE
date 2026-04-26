const TABS = [
  { id: 'terminal', label: 'Terminal' },
  { id: 'problems', label: 'Problems' },
  { id: 'debug', label: 'Debug' },
  { id: 'git', label: 'Git' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'tests', label: 'Tests' },
  { id: 'lsp', label: 'LSP' },
  { id: 'extensions', label: 'Extensions' },
]

export default function BottomDock({
  activeTab,
  onTabChange,
  terminalLines,
  terminalInput,
  onTerminalInput,
  onTerminalSend,
  problems,
  debugState,
  onDebugStart,
  onDebugStep,
  onDebugContinue,
  onDebugStop,
  onDebugAddBreakpoint,
  onDebugAddWatch,
  gitItems,
  taskItems,
  testItems,
  lspSessions,
  lspInsights,
  onJumpToLine,
  extensions,
}) {
  return (
    <section className="bottom-dock">
      <div className="dock-tabs">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={activeTab === tab.id ? 'is-active' : ''}
            onClick={() => onTabChange(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="dock-content">
        {activeTab === 'terminal' && (
          <div className="terminal-view">
            <div className="terminal-output">
              {terminalLines.map((line, idx) => (
                <div key={`term-${idx}`} className={`stream-${line.stream}`}>
                  {line.text}
                </div>
              ))}
            </div>
            <div className="terminal-input-row">
              <input
                value={terminalInput}
                onChange={(e) => onTerminalInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onTerminalSend()
                }}
                placeholder="Type and press Enter..."
              />
              <button type="button" onClick={onTerminalSend}>
                Send
              </button>
            </div>
          </div>
        )}
        {activeTab === 'problems' && (
          <div className="dock-list">
            {problems.length ? problems.map((p, idx) => <div key={`pb-${idx}`}>{p}</div>) : 'No problems'}
          </div>
        )}
        {activeTab === 'debug' && (
          <div className="dock-list">
            <div className="dock-section">
              <strong>Controls</strong>
              <div className="debug-control-row">
                <button type="button" className="dock-link-btn" onClick={onDebugStart}>
                  Start
                </button>
                <button type="button" className="dock-link-btn" onClick={onDebugStep}>
                  Step
                </button>
                <button type="button" className="dock-link-btn" onClick={onDebugContinue}>
                  Continue
                </button>
                <button type="button" className="dock-link-btn" onClick={onDebugStop}>
                  Stop
                </button>
              </div>
            </div>
            <div>Mode: {debugState.mode}</div>
            <div>Active step: {debugState.activeStep + 1}</div>
            <div>Current line: {debugState.currentLine}</div>
            <div>Breakpoints: {debugState.breakpoints.join(', ') || 'None'}</div>
            <div>Watches: {debugState.watches.join(', ') || 'None'}</div>
            <div className="debug-control-row">
              <button type="button" className="dock-link-btn" onClick={onDebugAddBreakpoint}>
                Add Breakpoint at Cursor
              </button>
              <button type="button" className="dock-link-btn" onClick={onDebugAddWatch}>
                Add Watch
              </button>
            </div>
            <div className="dock-section">
              <strong>Call Stack</strong>
              {debugState.callStack.length ? (
                debugState.callStack.map((frame, idx) => <div key={`frame-${idx}`}>{frame}</div>)
              ) : (
                <div>No call stack</div>
              )}
            </div>
          </div>
        )}
        {activeTab === 'git' && (
          <div className="dock-list">
            {gitItems.length
              ? gitItems.map((item) => (
                  <div key={`git-${item.path}`}>
                    [{item.status}] {item.path}
                  </div>
                ))
              : 'No git changes'}
          </div>
        )}
        {activeTab === 'tasks' && (
          <div className="dock-list">
            {taskItems.map((task) => (
              <div key={task.id}>
                {task.name}: {task.command}
              </div>
            ))}
          </div>
        )}
        {activeTab === 'tests' && (
          <div className="dock-list">
            {testItems.map((test) => (
              <div key={test.id}>
                [{test.status}] {test.name}
              </div>
            ))}
          </div>
        )}
        {activeTab === 'lsp' && (
          <div className="dock-list">
            {lspSessions.length
              ? lspSessions.map((session) => (
                  <div key={session.id}>
                    {session.command} ({session.id})
                  </div>
                ))
              : 'No active LSP sessions'}
            <div className="dock-section">
              <strong>Diagnostics ({lspInsights.diagnostics.length})</strong>
              {lspInsights.diagnostics.length ? (
                lspInsights.diagnostics.map((diag, idx) => (
                  <button
                    key={`diag-${idx}`}
                    type="button"
                    className="dock-link-btn"
                    onClick={() => onJumpToLine(diag.line)}
                  >
                    L{diag.line}:{diag.column} [{diag.severity}] {diag.message}
                  </button>
                ))
              ) : (
                <div>No diagnostics</div>
              )}
            </div>
            <div className="dock-section">
              <strong>Symbols ({lspInsights.symbols.length})</strong>
              {lspInsights.symbols.length ? (
                lspInsights.symbols.map((symbol, idx) => (
                  <button
                    key={`sym-${idx}`}
                    type="button"
                    className="dock-link-btn"
                    onClick={() => onJumpToLine(symbol.line)}
                  >
                    {symbol.kind} {symbol.name} (L{symbol.line})
                  </button>
                ))
              ) : (
                <div>No symbols</div>
              )}
            </div>
            <div className="dock-section">
              <strong>References ({lspInsights.references.length})</strong>
              {lspInsights.references.length ? (
                lspInsights.references.slice(0, 30).map((reference, idx) => (
                  <button
                    key={`ref-${idx}`}
                    type="button"
                    className="dock-link-btn"
                    onClick={() => onJumpToLine(reference.line)}
                  >
                    {reference.symbol} - L{reference.line}: {reference.preview}
                  </button>
                ))
              ) : (
                <div>No references</div>
              )}
            </div>
          </div>
        )}
        {activeTab === 'extensions' && (
          <div className="dock-list">
            {extensions.map((ext) => (
              <div key={ext.id}>
                {ext.name} - {ext.version}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
