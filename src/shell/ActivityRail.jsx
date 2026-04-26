export default function ActivityRail({ items, activeId, onSelect, position = 'left' }) {
  return (
    <nav className={`activity-rail ${position}`} aria-label={`${position} activity rail`}>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          className={activeId === item.id ? 'is-active' : ''}
          onClick={() => onSelect(item.id)}
          title={item.label}
          aria-label={item.label}
        >
          <span className="activity-icon">{item.icon}</span>
        </button>
      ))}
    </nav>
  )
}
