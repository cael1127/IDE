export default function ProblemsPanel({ problems = [], onJumpToLine }) {
  if (!problems.length) {
    return <div className="dock-list">No problems</div>
  }

  const grouped = problems.reduce((acc, item, idx) => {
    const file = item.fileName || 'Current file'
    if (!acc[file]) acc[file] = []
    acc[file].push({ ...item, idx })
    return acc
  }, {})

  return (
    <div className="dock-list">
      {Object.entries(grouped).map(([file, entries]) => (
        <div key={file} className="dock-section">
          <strong>
            {file} ({entries.length})
          </strong>
          {entries.map((problem) => (
            <button
              key={`problem-${problem.idx}`}
              type="button"
              className="dock-link-btn"
              onClick={() => onJumpToLine(problem.line)}
            >
              <span className={`problem-severity sev-${problem.severity || 'error'}`}>
                {String(problem.severity || 'error').toUpperCase()}
              </span>{' '}
              L{problem.line}:{problem.column} {problem.message}
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}
