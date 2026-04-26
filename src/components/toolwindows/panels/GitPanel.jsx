export default function GitPanel({
  gitItems,
  activeDiffPath,
  activeDiffText,
  currentBranch,
  branches = [],
  onRefresh,
  onStageAll,
  onUnstageAll,
  onStagePath,
  onUnstagePath,
  onShowDiff,
  onCommit,
  onCheckout,
  onCheckoutNew,
  onPull,
  onPullCustom,
  onPush,
}) {
  return (
    <div className="dock-list">
      <div className="dock-section">
        <strong>Branch</strong>
        <div className="git-branch-line">
          <span className="git-current-branch">{currentBranch || '—'}</span>
        </div>
        <div className="debug-control-row">
          <button type="button" className="dock-link-btn" onClick={onCheckoutNew}>
            New branch
          </button>
          <button type="button" className="dock-link-btn" onClick={onPull}>
            Pull
          </button>
          <button type="button" className="dock-link-btn" onClick={onPullCustom}>
            Pull (custom)
          </button>
          <button type="button" className="dock-link-btn" onClick={onPush}>
            Push
          </button>
        </div>
        <div className="git-branch-chips">
          {branches.map((b) => (
            <button
              key={b}
              type="button"
              className={`dock-link-btn git-branch-chip ${b === currentBranch ? 'is-active' : ''}`}
              onClick={() => onCheckout?.(b)}
            >
              {b}
            </button>
          ))}
        </div>
      </div>
      <div className="debug-control-row">
        <button type="button" className="dock-link-btn" onClick={onRefresh}>
          Refresh
        </button>
        <button type="button" className="dock-link-btn" onClick={onStageAll}>
          Stage All
        </button>
        <button type="button" className="dock-link-btn" onClick={onUnstageAll}>
          Unstage All
        </button>
        <button type="button" className="dock-link-btn" onClick={onCommit}>
          Commit
        </button>
      </div>
      {gitItems.length ? (
        gitItems.map((item) => (
          <div key={`git-${item.path}`} className="git-item-row">
            <span>
              [{item.status}] {item.path}
            </span>
            <div className="debug-control-row">
              <button type="button" className="dock-link-btn" onClick={() => onStagePath(item.path)}>
                Stage
              </button>
              <button type="button" className="dock-link-btn" onClick={() => onUnstagePath(item.path)}>
                Unstage
              </button>
              <button type="button" className="dock-link-btn" onClick={() => onShowDiff(item.path)}>
                Diff
              </button>
            </div>
          </div>
        ))
      ) : (
        <div>No git changes</div>
      )}
      <div className="dock-section">
        <strong>Diff {activeDiffPath ? `(${activeDiffPath})` : ''}</strong>
        <pre className="dock-diff">{activeDiffText || 'Select a file to view diff.'}</pre>
      </div>
    </div>
  )
}
