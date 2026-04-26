export function buildCommandRegistry({
  openWorkspace,
  saveFile,
  runActive,
  startDebug,
  quickOpen,
  toggleTheme,
  openSettings,
  refreshGit,
  focusSearch,
}) {
  return [
    { id: 'workbench.action.quickOpen', label: 'Go to File...', action: quickOpen },
    { id: 'workbench.action.showCommands', label: 'Show All Commands', action: openSettings },
    { id: 'workbench.action.files.openFolder', label: 'File: Open Workspace', action: openWorkspace },
    { id: 'workbench.action.files.save', label: 'File: Save Active File', action: saveFile },
    { id: 'workbench.action.findInFiles', label: 'Search: Find in Files', action: focusSearch },
    { id: 'workbench.action.tasks.runTask', label: 'Run: Run Active File', action: runActive },
    { id: 'workbench.debug.action.start', label: 'Debug: Start Session', action: startDebug },
    { id: 'workbench.view.scm', label: 'Git: Refresh Status', action: refreshGit },
    { id: 'workbench.action.toggleTheme', label: 'Preferences: Toggle Theme', action: toggleTheme },
    { id: 'workbench.action.openSettings', label: 'Preferences: Open Settings', action: openSettings },
  ]
}
