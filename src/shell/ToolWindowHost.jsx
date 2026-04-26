export default function ToolWindowHost({
  tabs,
  activeTab,
  onTabChange,
  renderTab,
  className = '',
}) {
  return (
    <section className={`tool-window-host ${className}`.trim()}>
      <div className="tool-window-tabs">
        {tabs.map((tab) => (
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
      <div className="tool-window-content">{renderTab(activeTab)}</div>
    </section>
  )
}
