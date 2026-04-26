export default function ProfilesPanel({
  title,
  items,
  emptyText,
  primaryActionLabel = 'Run',
  onPrimaryAction,
}) {
  return (
    <div className="dock-list">
      <strong>{title}</strong>
      {items.length ? (
        items.map((item) => (
          <div key={item.id} className="git-item-row">
            <div>{item.name}</div>
            <div className="dock-section">
              <code>
                {item.command} {(item.args || []).join(' ')}
              </code>
            </div>
            <div className="debug-control-row">
              <button type="button" className="dock-link-btn" onClick={() => onPrimaryAction?.(item)}>
                {primaryActionLabel}
              </button>
            </div>
          </div>
        ))
      ) : (
        <div>{emptyText}</div>
      )}
    </div>
  )
}
