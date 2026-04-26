export default function TerminalPanel({
  lines,
  terminalInput,
  onTerminalInput,
  onTerminalSend,
}) {
  return (
    <div className="terminal-view">
      <div className="terminal-output">
        {lines.map((line, idx) => (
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
          placeholder="Type command input..."
        />
        <button type="button" onClick={onTerminalSend}>
          Send
        </button>
      </div>
    </div>
  )
}
