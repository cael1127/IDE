function TreeNode({
  node,
  depth,
  selectedPath,
  expandedPaths,
  onToggleExpand,
  onSelectPath,
  onRename,
  onDelete,
}) {
  const expanded = expandedPaths.has(node.path)
  const hasChildren = node.is_dir && Array.isArray(node.children) && node.children.length > 0

  return (
    <div className="explorer-tree-node">
      <div
        className={`explorer-item ${selectedPath === node.path ? 'is-active' : ''}`}
        style={{ paddingLeft: `${8 + depth * 14}px` }}
      >
        {node.is_dir ? (
          <button
            type="button"
            className="explorer-inline-btn"
            onClick={() => onToggleExpand(node.path)}
            aria-label={expanded ? 'Collapse folder' : 'Expand folder'}
          >
            {expanded ? '▼' : '▶'}
          </button>
        ) : (
          <span className="explorer-inline-placeholder" />
        )}
        <button type="button" className="explorer-name-btn" onClick={() => onSelectPath(node)}>
          <span>{node.is_dir ? 'DIR' : 'FILE'}</span>
          {node.name}
        </button>
        <button type="button" className="explorer-inline-btn" onClick={() => onRename(node.path)}>
          Rename
        </button>
        <button type="button" className="explorer-inline-btn danger" onClick={() => onDelete(node.path)}>
          Delete
        </button>
      </div>

      {expanded &&
        hasChildren &&
        node.children.map((child) => (
          <TreeNode
            key={child.path}
            node={child}
            depth={depth + 1}
            selectedPath={selectedPath}
            expandedPaths={expandedPaths}
            onToggleExpand={onToggleExpand}
            onSelectPath={onSelectPath}
            onRename={onRename}
            onDelete={onDelete}
          />
        ))}
    </div>
  )
}

export default function FileExplorer({
  workspaceRoot,
  nodes,
  selectedPath,
  expandedPaths,
  onToggleExpand,
  onOpenWorkspace,
  onSelectPath,
  onCreateFile,
  onCreateFolder,
  onRenamePath,
  onDeletePath,
  onRefresh,
}) {
  return (
    <aside className="file-explorer">
      <div className="explorer-header">
        <strong>Explorer</strong>
        <div className="explorer-header-actions">
          <button type="button" onClick={onCreateFile}>
            New File
          </button>
          <button type="button" onClick={onCreateFolder}>
            New Folder
          </button>
          <button type="button" onClick={onRefresh}>
            Refresh
          </button>
        </div>
      </div>
      <button type="button" className="explorer-open-btn" onClick={onOpenWorkspace}>
        Open Workspace
      </button>
      <div className="explorer-root">{workspaceRoot || 'No workspace open'}</div>
      <div className="explorer-list">
        {nodes.map((node) => (
          <TreeNode
            key={node.path}
            node={node}
            depth={0}
            selectedPath={selectedPath}
            expandedPaths={expandedPaths}
            onToggleExpand={onToggleExpand}
            onSelectPath={onSelectPath}
            onRename={onRenamePath}
            onDelete={onDeletePath}
          />
        ))}
      </div>
    </aside>
  )
}
