import { useCallback, useEffect, useRef, useState } from 'react'
import MonacoEditor from './editor/MonacoEditor'
import VisualizationTabs from './components/VisualizationTabs'
import FileExplorer from './components/shell/FileExplorer'
import CommandPalette from './components/shell/CommandPalette'
import SearchPanel from './components/shell/SearchPanel'
import QuickOpenModal from './components/shell/QuickOpenModal'
import IdeShell from './shell/IdeShell'
import ToolWindowHost from './shell/ToolWindowHost'
import ActivityRail from './shell/ActivityRail'
import { buildCommandRegistry } from './core/commands/commandRegistry'
import { useGlobalKeymap } from './core/keymap/useGlobalKeymap'
import {
  BOTTOM_TOOLWINDOW_TABS,
  LEFT_TOOLWINDOW_TABS,
  RIGHT_TOOLWINDOW_TABS,
} from './components/toolwindows/registry'
import TerminalPanel from './components/toolwindows/panels/TerminalPanel'
import ProblemsPanel from './components/toolwindows/panels/ProblemsPanel'
import DebugPanel from './components/toolwindows/panels/DebugPanel'
import GitPanel from './components/toolwindows/panels/GitPanel'
import LspPanel from './components/toolwindows/panels/LspPanel'
import RunPanel from './components/toolwindows/panels/RunPanel'
import StructurePanel from './components/toolwindows/panels/StructurePanel'
import SimpleListPanel from './components/toolwindows/panels/SimpleListPanel'
import TestsPanel from './components/toolwindows/panels/TestsPanel'
import { DEFAULT_LANGUAGE_ID, LANGUAGES } from './data/languages'
import { buildSimulationFallback } from './runtime/runtimeAdapter'
import { DEFAULT_EXTENSIONS } from './features/extensions/extensionRegistry'
import { useWorkspaceDocuments } from './features/workspace/useWorkspaceDocuments'
import { useRunController } from './features/run/useRunController'
import { useDebugSession } from './features/debug/useDebugSession'
import { useDapTransport } from './features/debug/useDapTransport'
import { useLspInsights } from './features/lsp/useLspInsights'
import { useGitWorkspace } from './features/git/useGitWorkspace'
import { useProblemsModel } from './features/run/useProblemsModel'
import { useIdeSettings } from './features/settings/useIdeSettings'
import { useSystemHealth } from './features/diagnostics/useSystemHealth'
import { useWorkspaceProfiles } from './features/tasks/useWorkspaceProfiles'
import { useWorkspaceTests } from './features/tests/useWorkspaceTests'
import ProfilesPanel from './components/toolwindows/panels/ProfilesPanel'
import {
  replaceInWorkspace,
  setExecutionMode,
  setWorkspaceTrust,
  getWorkspaceTrust,
  extensionHostList,
  extensionHostStart,
  extensionHostStop,
} from './bridge/tauriBridge'

export default function AppRework() {
  const settings = useIdeSettings()
  const theme = settings.settings.theme
  const [cursor, setCursor] = useState({ line: 1, col: 1 })
  const [isPaletteOpen, setIsPaletteOpen] = useState(false)
  const [isQuickOpen, setIsQuickOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [activeLeftTab, setActiveLeftTab] = useState('project')
  const [activeRightTab, setActiveRightTab] = useState('insights')
  const [activeBottomTab, setActiveBottomTab] = useState('run')
  const [activeVizTab, setActiveVizTab] = useState('output')
  const [draggedTabPath, setDraggedTabPath] = useState('')
  const [expandedPaths, setExpandedPaths] = useState(() => new Set())
  const [splitEditor, setSplitEditor] = useState(false)
  const [workspaceTrusted, setWorkspaceTrusted] = useState(false)
  const [extensionHostSessions, setExtensionHostSessions] = useState([])
  const runHandlerRef = useRef(() => {})
  const editorApiRef = useRef(null)

  const workspace = useWorkspaceDocuments()
  const { initializeWorkspace, openWorkspacePrompt, saveActiveFile, refreshExplorer } = {
    initializeWorkspace: workspace.initializeWorkspace,
    openWorkspacePrompt: workspace.openWorkspacePrompt,
    saveActiveFile: workspace.saveActiveFile,
    refreshExplorer: () => workspace.refreshExplorerTree(),
  }
  const activeLanguageId = workspace.activeFile?.languageId ?? DEFAULT_LANGUAGE_ID
  const activeLanguage =
    LANGUAGES.find((entry) => entry.id === activeLanguageId) ?? LANGUAGES[0]
  const activeCode = workspace.activeFile?.content ?? ''

  const runController = useRunController({
    workspaceRoot: workspace.workspaceRoot,
    activeFile: workspace.activeFile,
    activeLanguageId,
    executionMode: settings.settings.executionMode,
    fallbackRunner: buildSimulationFallback,
  })
  const lsp = useLspInsights({
    activeFile: workspace.activeFile,
    activeLanguageId,
    workspaceRoot: workspace.workspaceRoot,
  })
  const problems = useProblemsModel({
    runProblems: runController.runProblems,
    lspInsights: lsp.lspInsights,
    activeFile: workspace.activeFile,
  })
  const git = useGitWorkspace({
    workspaceRoot: workspace.workspaceRoot,
  })
  const refreshGit = git.refresh
  const debug = useDebugSession({
    activeFile: workspace.activeFile,
    activeLanguageId,
    cursorLine: cursor.line,
    onJumpToLine: (line) => editorApiRef.current?.revealLine(line),
  })
  const dapTransport = useDapTransport({ workspaceRoot: workspace.workspaceRoot })
  const health = useSystemHealth()
  const workspaceProfiles = useWorkspaceProfiles({ workspaceRoot: workspace.workspaceRoot })
  const workspaceTests = useWorkspaceTests({
    workspaceRoot: workspace.workspaceRoot,
    quickOpenFiles: workspace.quickOpenFiles,
  })

  const runActive = useCallback(async () => {
    await runController.runActive(activeCode, activeLanguage)
  }, [runController, activeCode, activeLanguage])

  useEffect(() => {
    runHandlerRef.current = runActive
  }, [runActive])

  useEffect(() => {
    setExecutionMode(settings.settings.executionMode).catch(() => {})
  }, [settings.settings.executionMode])

  useEffect(() => {
    initializeWorkspace()
  }, [initializeWorkspace])

  useEffect(() => {
    if (!workspace.workspaceRoot) return
    refreshGit()
    getWorkspaceTrust()
      .then((entry) => setWorkspaceTrusted(entry.trusted))
      .catch(() => setWorkspaceTrusted(false))
  }, [workspace.workspaceRoot, refreshGit])

  const refreshExtensionHosts = useCallback(async () => {
    const sessions = await extensionHostList().catch(() => [])
    setExtensionHostSessions(sessions)
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      refreshExtensionHosts()
    }, 0)
    return () => clearTimeout(timer)
  }, [refreshExtensionHosts])

  useEffect(() => {
    const listener = () => runHandlerRef.current()
    window.addEventListener('ide:run-active', listener)
    return () => window.removeEventListener('ide:run-active', listener)
  }, [])

  useGlobalKeymap({
    onSave: saveActiveFile,
    onRun: () => runHandlerRef.current(),
    onCommandPalette: () => setIsPaletteOpen(true),
    onQuickOpen: () => setIsQuickOpen(true),
    onSearchInFiles: () => setActiveLeftTab('search'),
  })

  const jumpToLine = (line) => {
    if (!line || !editorApiRef.current) return
    editorApiRef.current.revealLine(line)
  }

  const commands = [
    ...buildCommandRegistry({
      openWorkspace: openWorkspacePrompt,
      saveFile: saveActiveFile,
      runActive,
      startDebug: debug.start,
      quickOpen: () => setIsQuickOpen(true),
      toggleTheme: () => settings.setTheme(theme === 'dark' ? 'light' : 'dark'),
      openSettings: () => setIsSettingsOpen(true),
      refreshGit,
      focusSearch: () => setActiveLeftTab('search'),
    }),
    ...workspaceProfiles.profileCommands.map((entry) => ({
      id: entry.id,
      label: entry.label,
      action: () => {
        if (entry.profileType === 'task') {
          runController.runTaskProfile(entry.profile)
          setActiveBottomTab('run')
          return
        }
        dapTransport.startAdapterProfile(entry.profile)
        setActiveBottomTab('debug')
      },
    })),
    ...workspaceTests.commandEntries.map((entry) => ({
      id: entry.id,
      label: entry.label,
      action: () => {
        runController.runTaskProfile(entry.profile)
        setActiveBottomTab('tests')
      },
    })),
  ]

  const toggleExpand = (path) => {
    setExpandedPaths((current) => {
      const next = new Set(current)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
  }

  const leftRailItems = [
    { id: 'project', label: 'Project', icon: 'PRJ' },
    { id: 'search', label: 'Search', icon: 'SRC' },
  ]

  const rightRailItems = [
    { id: 'insights', label: 'Insights', icon: 'INS' },
    { id: 'structure', label: 'Structure', icon: 'STR' },
  ]

  const topBar = (
    <header className="title-bar">
      <div className="window-dots">
        <span />
        <span />
        <span />
      </div>
      <h1>Polyglot IDE - JetBrains Mode</h1>
      <div className="title-actions">
        <button type="button" className="toggle-btn" onClick={() => setIsPaletteOpen(true)}>
          Command Palette
        </button>
        <button type="button" className="toggle-btn" onClick={openWorkspacePrompt}>
          Open Project
        </button>
        <button
          type="button"
          className="toggle-btn"
          onClick={() => settings.setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
          Theme: {theme}
        </button>
      </div>
    </header>
  )

  const centerPane = (
    <section className="editor-pane jet-editor-pane">
      <div className="editor-toolbar">
        <div className="editor-breadcrumbs">
          {workspace.activeFile?.path || workspace.workspaceRoot || 'No file selected'}
        </div>
        <div className="language-tabs compact">
          {LANGUAGES.map((language) => (
            <button
              key={language.id}
              type="button"
              className={`language-tab ${activeLanguageId === language.id ? 'is-active' : ''}`}
              onClick={() => workspace.setActiveFileLanguage(language.id)}
              disabled={!workspace.activeFile}
            >
              {language.name}
            </button>
          ))}
        </div>
      </div>
      <div className="editor-tabs">
        {workspace.openFiles.map((file) => (
          <div
            key={file.path}
            className={`editor-tab-wrap ${workspace.activeFilePath === file.path ? 'is-active' : ''}`}
          >
            <button
              type="button"
              className="editor-tab"
              draggable
              onDragStart={() => setDraggedTabPath(file.path)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => {
                const targetIndex = workspace.openFiles.findIndex((entry) => entry.path === file.path)
                if (draggedTabPath) workspace.moveFile(draggedTabPath, targetIndex)
                setDraggedTabPath('')
              }}
              onClick={() => workspace.setActiveFilePath(file.path)}
            >
              {file.pinned ? 'PIN ' : ''}
              {file.name}
              {file.dirty ? ' *' : ''}
            </button>
            <button
              type="button"
              className="editor-tab-close"
              onClick={() => workspace.togglePin(file.path)}
              aria-label={`Pin ${file.name}`}
            >
              {file.pinned ? 'Unpin' : 'Pin'}
            </button>
            <button
              type="button"
              className="editor-tab-close"
              onClick={() => workspace.closeFile(file.path)}
              aria-label={`Close ${file.name}`}
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <div className={`editor-groups ${splitEditor ? 'split' : ''}`}>
        <MonacoEditor
          value={activeCode}
          language={activeLanguageId}
          onChange={workspace.setActiveCode}
          onCursorChange={setCursor}
          diagnostics={lsp.lspInsights.diagnostics}
          settings={settings.settings}
          onReady={(api) => {
            editorApiRef.current = api
          }}
        />
        {splitEditor && (
          <MonacoEditor
            value={activeCode}
            language={activeLanguageId}
            onChange={workspace.setActiveCode}
            onCursorChange={setCursor}
            diagnostics={lsp.lspInsights.diagnostics}
            settings={settings.settings}
          />
        )}
      </div>
    </section>
  )

  const leftPane = (
    <div className="pane-with-rail">
      <ActivityRail
        items={leftRailItems}
        activeId={activeLeftTab}
        onSelect={setActiveLeftTab}
        position="left"
      />
      <ToolWindowHost
        tabs={LEFT_TOOLWINDOW_TABS}
        activeTab={activeLeftTab}
        onTabChange={setActiveLeftTab}
        renderTab={(tab) => {
          if (tab === 'project') {
            return (
              <FileExplorer
                workspaceRoot={workspace.workspaceRoot}
                nodes={workspace.explorerNodes}
                selectedPath={workspace.activeFilePath}
              expandedPaths={expandedPaths}
              onToggleExpand={toggleExpand}
                onOpenWorkspace={openWorkspacePrompt}
                onSelectPath={workspace.openNode}
              onCreateFile={() => workspace.createEntryPrompt('file')}
              onCreateFolder={() => workspace.createEntryPrompt('directory')}
              onRenamePath={workspace.renameEntryPrompt}
              onDeletePath={workspace.deleteEntry}
              onRefresh={() => refreshExplorer()}
              />
            )
          }
          return (
            <SearchPanel
              onSearch={async (query, replacement, isReplace) => {
                if (isReplace) {
                  const outcome = await replaceInWorkspace(query, replacement).catch(() => null)
                  await workspace.refreshExplorerTree()
                  if (workspace.activeFile) {
                    const refreshed = await workspace.openQuickFile({
                      path: workspace.activeFile.path,
                      name: workspace.activeFile.name,
                    })
                    void refreshed
                  }
                  return outcome
                }
                await workspace.runSearch(query)
                return null
              }}
              results={workspace.searchResults}
              onOpenResult={(hit) =>
                workspace.openNode({ path: hit.path, name: hit.path.split('\\').pop(), is_dir: false })
              }
            />
          )
        }}
      />
    </div>
  )

  const rightPane = (
    <div className="pane-with-rail right">
      <ToolWindowHost
        tabs={RIGHT_TOOLWINDOW_TABS}
        activeTab={activeRightTab}
        onTabChange={setActiveRightTab}
        renderTab={(tab) =>
          tab === 'insights' ? (
            <VisualizationTabs
              activeTab={activeVizTab}
              setActiveTab={setActiveVizTab}
              execution={runController.execution}
              isRunning={runController.isRunning}
            />
          ) : (
            <StructurePanel lspInsights={lsp.lspInsights} onJumpToLine={jumpToLine} />
          )
        }
      />
      <ActivityRail
        items={rightRailItems}
        activeId={activeRightTab}
        onSelect={setActiveRightTab}
        position="right"
      />
    </div>
  )

  const bottomPane = (
    <ToolWindowHost
      tabs={BOTTOM_TOOLWINDOW_TABS}
      activeTab={activeBottomTab}
      onTabChange={setActiveBottomTab}
      renderTab={(tab) => {
        if (tab === 'run') {
          return <RunPanel execution={runController.execution} statusText={runController.statusText} />
        }
        if (tab === 'terminal') {
          return (
            <TerminalPanel
              lines={runController.terminalLines}
              terminalInput={runController.terminalInput}
              onTerminalInput={runController.setTerminalInput}
              onTerminalSend={runController.sendTerminalLine}
            />
          )
        }
        if (tab === 'problems') {
          return <ProblemsPanel problems={problems} onJumpToLine={jumpToLine} />
        }
        if (tab === 'debug') {
          return (
            <DebugPanel
              debugState={debug.debugState}
              dapAdapters={dapTransport.adapters}
              dapOutput={dapTransport.adapterOutput}
              onStart={debug.start}
              onStep={debug.step}
              onContinue={debug.continueRun}
              onStop={debug.stop}
              onAddBreakpoint={debug.addBreakpointAtCursor}
              onAddWatch={debug.addWatchPrompt}
              onDapStart={dapTransport.startAdapterPrompt}
              onDapStop={dapTransport.stopAdapter}
              onDapInitialize={dapTransport.sendInitialize}
            />
          )
        }
        if (tab === 'git') {
          return (
            <GitPanel
              gitItems={git.gitItems}
              activeDiffPath={git.activeDiffPath}
              activeDiffText={git.activeDiffText}
              currentBranch={git.currentBranch}
              branches={git.branches}
              onRefresh={git.refresh}
              onStageAll={git.stageAll}
              onUnstageAll={git.unstageAll}
              onStagePath={git.stagePath}
              onUnstagePath={git.unstagePath}
              onShowDiff={git.showDiff}
              onCommit={git.commitPrompt}
              onCheckout={git.checkout}
              onCheckoutNew={git.checkoutNew}
              onPull={git.pull}
              onPullCustom={git.pullCustom}
              onPush={git.push}
            />
          )
        }
        if (tab === 'tasks') {
          return (
            <ProfilesPanel
              title="Workspace Tasks"
              items={workspaceProfiles.tasks}
              emptyText="No tasks found. Add .vscode/tasks.json"
              primaryActionLabel="Run Task"
              onPrimaryAction={(profile) => {
                runController.runTaskProfile(profile)
                setActiveBottomTab('run')
              }}
            />
          )
        }
        if (tab === 'tests') {
          return (
            <TestsPanel
              testProfiles={workspaceTests.testProfiles}
              discoveredTests={workspaceTests.discoveredTests}
              onRunProfile={(profile) => {
                runController.runTaskProfile(profile)
                setActiveBottomTab('run')
              }}
              onOpenTestFile={(file) =>
                workspace.openNode({ path: file.path, name: file.name, is_dir: false })
              }
            />
          )
        }
        if (tab === 'lsp') {
          return (
            <LspPanel
              lspSessions={lsp.lspSessions}
              lspInsights={lsp.lspInsights}
              lspStatus={lsp.lspStatus}
              lspError={lsp.lspError}
              onToggleSession={lsp.toggleSession}
              onJumpToLine={jumpToLine}
            />
          )
        }
        return (
          <div className="dock-list">
            <SimpleListPanel
              title="Extensions"
              items={DEFAULT_EXTENSIONS}
              renderItem={(entry) => `${entry.name} - ${entry.version}`}
            />
            <ProfilesPanel
              title="Launch Profiles"
              items={workspaceProfiles.launchProfiles}
              emptyText="No launch profiles found. Add .vscode/launch.json"
              primaryActionLabel="Start Adapter"
              onPrimaryAction={(profile) => {
                dapTransport.startAdapterProfile(profile)
                setActiveBottomTab('debug')
              }}
            />
          </div>
        )
      }}
    />
  )

  const statusBar = (
    <footer className="status-bar">
      <div className="status-actions">
        <button type="button" className="run-btn" onClick={runActive} disabled={runController.isRunning}>
          {runController.isRunning ? 'Running...' : 'Run'}
        </button>
        <button type="button" className="clear-btn" onClick={saveActiveFile}>
          Save
        </button>
        <button type="button" className="clear-btn" onClick={() => setSplitEditor((current) => !current)}>
          {splitEditor ? 'Single Editor' : 'Split Editor'}
        </button>
        {runController.activeProcessId && (
          <button type="button" className="clear-btn" onClick={runController.stopRun}>
            Stop
          </button>
        )}
      </div>
      <div className="status-meta">
        <span>{workspace.workspaceRoot || 'No workspace'}</span>
        <span>{workspaceTrusted ? 'Trusted' : 'Untrusted'}</span>
        <span>Proc {health.active_processes}</span>
        <span>DAP {health.active_debug_adapters}</span>
        <span>LSP {health.active_lsp_sessions}</span>
        <span>{activeLanguage.name}</span>
        <span>{runController.statusText}</span>
        <span>Ln {cursor.line}, Col {cursor.col}</span>
      </div>
    </footer>
  )

  return (
    <div className={`ide-root ${theme === 'dark' ? 'theme-dark' : 'theme-light'}`}>
      <IdeShell
        topBar={topBar}
        leftPane={leftPane}
        centerPane={centerPane}
        rightPane={rightPane}
        bottomPane={bottomPane}
        statusBar={statusBar}
      />
      <CommandPalette open={isPaletteOpen} onClose={() => setIsPaletteOpen(false)} commands={commands} />
      <QuickOpenModal
        open={isQuickOpen}
        files={workspace.quickOpenFiles}
        onClose={() => setIsQuickOpen(false)}
        onOpen={workspace.openQuickFile}
      />
      {isSettingsOpen && (
        <div className="overlay" role="dialog" aria-label="Settings">
          <div className="palette">
            <h3>IDE Settings</h3>
            <label className="settings-row">
              Font size
              <input
                type="number"
                min={11}
                max={26}
                value={settings.settings.fontSize}
                onChange={(event) => settings.setFontSize(Number(event.target.value) || 14)}
              />
            </label>
            <label className="settings-row">
              Word wrap
              <select
                value={settings.settings.wordWrap}
                onChange={(event) => settings.setWordWrap(event.target.value)}
              >
                <option value="off">Off</option>
                <option value="on">On</option>
              </select>
            </label>
            <label className="settings-row">
              Minimap
              <input
                type="checkbox"
                checked={settings.settings.minimap}
                onChange={(event) => settings.setMinimap(event.target.checked)}
              />
            </label>
            <label className="settings-row">
              Execution mode
              <select
                value={settings.settings.executionMode}
                onChange={(event) => settings.setExecutionMode(event.target.value)}
              >
                <option value="local">Local</option>
                <option value="sandbox">Sandbox</option>
              </select>
            </label>
            <label className="settings-row">
              Workspace trust
              <input
                type="checkbox"
                checked={workspaceTrusted}
                onChange={async (event) => {
                  const trusted = event.target.checked
                  await setWorkspaceTrust(trusted).catch(() => {})
                  setWorkspaceTrusted(trusted)
                }}
              />
            </label>
            <div className="dock-section">
              <strong>Extension Host</strong>
              <div className="debug-control-row">
                <button
                  type="button"
                  className="dock-link-btn"
                  onClick={async () => {
                    await extensionHostStart('node', ['-e', "setInterval(() => {}, 10000)"]).catch(() => {})
                    await refreshExtensionHosts()
                  }}
                >
                  Start Host
                </button>
                <button
                  type="button"
                  className="dock-link-btn"
                  onClick={async () => {
                    if (!extensionHostSessions[0]) return
                    await extensionHostStop(extensionHostSessions[0].id).catch(() => {})
                    await refreshExtensionHosts()
                  }}
                >
                  Stop Host
                </button>
              </div>
              <div>{extensionHostSessions.length} host session(s)</div>
            </div>
            <button type="button" className="palette-close" onClick={() => setIsSettingsOpen(false)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
