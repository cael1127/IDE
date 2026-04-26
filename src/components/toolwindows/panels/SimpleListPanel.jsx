export default function SimpleListPanel({ title, items, renderItem }) {
  return (
    <div className="dock-list">
      <strong>{title}</strong>
      {items.length ? items.map((item) => <div key={item.id}>{renderItem(item)}</div>) : <div>None</div>}
    </div>
  )
}
