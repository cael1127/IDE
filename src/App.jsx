import { useEffect, useMemo, useRef, useState } from 'react'
import MonacoEditor from './editor/MonacoEditor'
import VisualizationTabs from './components/VisualizationTabs'
import { DEFAULT_LANGUAGE_ID, LANGUAGES } from './data/languages'
import FileExplorer from './components/shell/FileExplorer'
import CommandPalette from './components/shell/CommandPalette'
import SearchPanel from './components/shell/SearchPanel'
import BottomDock from './components/shell/BottomDock'
import {
  detectRuntime,
  debugAddWatch,
  debugContinue,
  debugGet,
  debugSetBreakpoints,
  debugStart,
  debugStepOver,
  debugStop,
  getWorkspaceRoot,
  gitCommit,
  gitStage,
  gitStatus,
  gitUnstage,
  killProcess,
  listDir,
  listenProcessExit,
  listenProcessOutput,
  lspStart,
  lspStop,
  lspAnalyzeDocument,
  openWorkspace,
  readWorkspaceFile,
  searchWorkspace,
  sendProcessInput,
  startProcess,
  writeWorkspaceFile,
} from './bridge/tauriBridge'
import { createExecutionSession, parseProcessOutput } from './runtime/runSession'
import { applyDebugSession, createDebugState, toggleBreakpoint } from './runtime/debug/debugState'
import { DEFAULT_TASKS } from './features/tasks/taskCatalog'
import { DEFAULT_TESTS } from './features/tests/testCatalog'
import { DEFAULT_EXTENSIONS } from './features/extensions/extensionRegistry'
import { LSP_PROFILES } from './features/lsp/lspProfiles'
import { buildSimulationFallback } from './runtime/runtimeAdapter'

const FILE_LANGUAGE_MAP = {
  py: 'python',
  js: 'javascript',
  ts: 'typescript',
  java: 'java',
  c: 'c',
  cpp: 'cpp',
  cs: 'csharp',
  go: 'go',
  rs: 'rust',
  rb: 'ruby',
  php: 'php',
  swift: 'swift',
  kt: 'kotlin',
  r: 'r',
  sql: 'sql',
}

const RUN_CONFIGS = {
  python: (file) => ({ command: 'python', args: [file.path] }),
  javascript: (file) => ({ command: 'node', args: [file.path] }),
  typescript: (file) => ({ command: 'ts-node', args: [file.path] }),
  ruby: (file) => ({ command: 'ruby', args: [file.path] }),
  php: (file) => ({ command: 'php', args: [file.path] }),
  go: (file) => ({ command: 'go', args: ['run', file.path] }),
  rust: () => ({ command: 'cargo', args: ['run'] }),
}

function inferLanguage(path, fallback = DEFAULT_LANGUAGE_ID) {
  if (!path) return fallback
  const extension = path.split('.').pop()?.toLowerCase()
  return FILE_LANGUAGE_MAP[extension] ?? fallback
}

function App() {
  const [theme, setTheme] = useState('dark')
  const [activeLanguageId, setActiveLanguageId] = useState(DEFAULT_LANGUAGE_ID)
  const [activeVizTab, setActiveVizTab] = useState('output')
  const [activeDockTab, setActiveDockTab] = useState('terminal')
  const [cursor, setCursor] = useState({ line: 1, col: 1 })
  const [isRunning, setIsRunning] = useState(false)
  const [statusText, setStatusText] = useState('Ready')
  const [execution, setExecution] = useState(null)
  const [workspaceRoot, setWorkspaceRoot] = useState('')
  const [explorerNodes, setExplorerNodes] = useState([])
  const [openFiles, setOpenFiles] = useState([])
  const [activeFilePath, setActiveFilePath] = useState('')
  const [isPaletteOpen, setIsPaletteOpen] = useState(false)
  const [searchResults, setSearchResults] = useState([])
  const [terminalLines, setTerminalLines] = useState([])
  const [terminalInput, setTerminalInput] = useState('')
  const [activeProcessId, setActiveProcessId] = useState('')
  const [problems, setProblems] = useState([])
  const [debugState, setDebugState] = useState(createDebugState())
  const [gitItems, setGitItems] = useState([])
  const [lspSessions, setLspSessions] = useState([])
  const [lspInsights, setLspInsights] = useState({
    diagnostics: [],
    symbols: [],
    references: [],
    language: '',
    path: '',
  })
  const runHandlerRef = useRef(() => {})
  const editorApiRef = useRef(null)

  const activeLanguage = useMemo(
    () => LANGUAGES.find((lang) => lang.id === activeLanguageId) ?? LANGUAGES[0],
    [activeLanguageId],
  )
  const activeFile = useMemo(
    () => openFiles.find((file) => file.path === activeFilePath) ?? null,
    [openFiles, activeFilePath],
  )
  const code = activeFile?.content ?? activeLanguage.starter

  useEffect(() => {
    const runListener = () => runHandlerRef.current()
    window.addEventListener('ide:run-active', runListener)
    return () => window.removeEventListener('ide:run-active', runListener)
  }, [])

  useEffect(() => {
    const file = activeFile
    if (!file) {
      setLspInsights({
        diagnostics: [],
        symbols: [],
        references: [],
        language: '',
        path: '',
      })
      return
    }
    const timer = setTimeout(async () => {
      const analysis = await lspAnalyzeDocument(
        file.languageId,
        file.path,
        file.content,
      ).catch(() => null)
      if (!analysis) return
      setLspInsights(analysis)
      setProblems(
        analysis.diagnostics.map(
          (diag) => `L${diag.line}:${diag.column} [${diag.severity}] ${diag.message}`,
        ),
      )
    }, 220)
    return () => clearTimeout(timer)
  }, [activeFile])

  useEffect(() => {
    ;(async () => {
      try {
        const root = await getWorkspaceRoot()
        if (root) {
          setWorkspaceRoot(root)
          const nodes = await listDir(root)
          setExplorerNodes(nodes)
        }
      } catch {
        // no-op in browser mode
      }
    })()
  }, [])

  useEffect(() => {
    let unlistenOut = () => {}
    let unlistenExit = () => {}
    ;(async () => {
      unlistenOut = await listenProcessOutput((payload) => {
        setTerminalLines((current) => [...current, payload])
      })
      unlistenExit = await listenProcessExit((payload) => {
        setTerminalLines((current) => {
          const next = [
            ...current,
            { stream: 'meta', text: `Process ${payload.id} exited (${payload.code ?? 'n/a'})` },
          ]
          setExecution(createExecutionSession(parseProcessOutput(next), 'runtime'))
          return next
        })
        setActiveProcessId('')
      })
    })()
    return () => {
      unlistenOut?.()
      unlistenExit?.()
    }
  }, [])

  const setActiveCode = (nextCode) => {
    if (!activeFile) return
    setOpenFiles((files) =>
      files.map((file) =>
        file.path === activeFile.path ? { ...file, content: nextCode, dirty: true } : file,
      ),
    )
  }

  const openFileNode = async (node) => {
    if (node.is_dir) {
      try {
        const nodes = await listDir(node.path)
        setExplorerNodes(nodes)
      } catch (error) {
        setStatusText(String(error))
      }
      return
    }
    if (openFiles.some((file) => file.path === node.path)) {
      setActiveFilePath(node.path)
      return
    }
    try {
      const content = await readWorkspaceFile(node.path)
      const languageId = inferLanguage(node.path)
      setOpenFiles((files) => [
        ...files,
        { ...node, content, dirty: false, languageId },
      ])
      setActiveLanguageId(languageId)
      setActiveFilePath(node.path)
    } catch (error) {
      setStatusText(String(error))
    }
  }

  const handleOpenWorkspace = async () => {
    const candidate = window.prompt('Workspace path')
    if (!candidate) return
    try {
      const nodes = await openWorkspace(candidate)
      setWorkspaceRoot(candidate)
      setExplorerNodes(nodes)
      setStatusText('Workspace opened')
      setOpenFiles([])
      setActiveFilePath('')
      setGitItems(await gitStatus(candidate).catch(() => []))
    } catch (error) {
      setStatusText(`Workspace open failed: ${String(error)}`)
    }
  }

  const handleLanguageSwitch = (languageId) => {
    const nextLanguage = LANGUAGES.find((language) => language.id === languageId)
    if (!nextLanguage) {
      return
    }
    setActiveLanguageId(languageId)
    if (activeFile) {
      setOpenFiles((files) =>
        files.map((file) =>
          file.path === activeFile.path
            ? { ...file, languageId: nextLanguage.id, content: nextLanguage.starter, dirty: true }
            : file,
        ),
      )
    }
    setExecution(null)
    setStatusText(`${nextLanguage.name} starter loaded`)
    setCursor({ line: 1, col: 1 })
  }

  const handleSaveActive = async () => {
    if (!activeFile) return
    try {
      await writeWorkspaceFile(activeFile.path, activeFile.content)
      setOpenFiles((files) =>
        files.map((file) => (file.path === activeFile.path ? { ...file, dirty: false } : file)),
      )
      setStatusText('File saved')
    } catch (error) {
      setStatusText(`Save failed: ${String(error)}`)
    }
  }

  const handleRun = async () => {
    const languageId = activeFile?.languageId ?? activeLanguage.id
    const runtime = await detectRuntime(languageId).catch(() => ({
      available: false,
      message: 'Runtime detection unavailable',
    }))
    setIsRunning(true)
    setStatusText(runtime.message)
    setTerminalLines([])

    if (runtime.available && activeFile && RUN_CONFIGS[languageId]) {
      const runConfig = RUN_CONFIGS[languageId](activeFile)
      try {
        const started = await startProcess(runConfig.command, runConfig.args, workspaceRoot || undefined)
        setActiveProcessId(started.id)
        setDebugState((current) => ({ ...current, mode: 'running' }))
        setProblems([])
      } catch (error) {
        setProblems([String(error)])
      } finally {
        setIsRunning(false)
      }
      return
    }

    await new Promise((resolve) => setTimeout(resolve, 250))
    const simulated = buildSimulationFallback(code, activeLanguage)
    setExecution(createExecutionSession(simulated.result, simulated.mode))
    setStatusText(simulated.mode === 'modified' ? 'Fallback simulation mode' : 'Simulation complete')
    setDebugState((current) => ({ ...current, mode: 'simulated' }))
    setIsRunning(false)
  }

  runHandlerRef.current = handleRun

  const clearWorkspace = () => {
    setOpenFiles([])
    setActiveFilePath('')
    setExecution(null)
    setTerminalLines([])
    setCursor({ line: 1, col: 1 })
    setStatusText('Workspace buffers cleared')
  }

  const runSearch = async (query) => {
    try {
      const hits = await searchWorkspace(query)
      setSearchResults(hits)
    } catch (error) {
      setStatusText(`Search failed: ${String(error)}`)
    }
  }

  const refreshGit = async () => {
    if (!workspaceRoot) return
    const status = await gitStatus(workspaceRoot).catch(() => [])
    setGitItems(status)
  }

  const stageAll = async () => {
    if (!workspaceRoot) return
    await gitStage(workspaceRoot, '.').catch((error) => setStatusText(String(error)))
    await refreshGit()
  }

  const unstageAll = async () => {
    if (!workspaceRoot) return
    await gitUnstage(workspaceRoot, '.').catch((error) => setStatusText(String(error)))
    await refreshGit()
  }

  const commitChanges = async () => {
    if (!workspaceRoot) return
    const message = window.prompt('Commit message')
    if (!message) return
    await gitCommit(workspaceRoot, message).catch((error) => setStatusText(String(error)))
    await refreshGit()
  }

  const commands = [
    { id: 'open-workspace', label: 'Workspace: Open Folder', action: handleOpenWorkspace },
    { id: 'save-file', label: 'File: Save Active File', action: handleSaveActive },
    { id: 'run-file', label: 'Run: Run Active File', action: handleRun },
    { id: 'search', label: 'Search: Focus Search Panel', action: () => setStatusText('Use search panel below') },
    {
      id: 'git-refresh',
      label: 'Git: Refresh Status',
      action: refreshGit,
    },
    { id: 'git-stage-all', label: 'Git: Stage All', action: stageAll },
    { id: 'git-unstage-all', label: 'Git: Unstage All', action: unstageAll },
    { id: 'git-commit', label: 'Git: Commit', action: commitChanges },
  ]

  const sendTerminalLine = async () => {
    if (!terminalInput.trim()) return
    if (activeProcessId) {
      await sendProcessInput(activeProcessId, `${terminalInput}\n`).catch((error) =>
        setProblems((cur) => [...cur, String(error)]),
      )
    }
    setTerminalInput('')
  }

  const toggleLsp = async () => {
    const active = lspSessions[0]
    if (active) {
      await lspStop(active.id).catch(() => {})
      setLspSessions([])
      setStatusText('LSP stopped')
      return
    }
    const language = activeFile?.languageId ?? activeLanguage.id
    const profile = LSP_PROFILES[language]
    if (!profile || !workspaceRoot) {
      setStatusText('No LSP profile or workspace configured')
      return
    }
    const session = await lspStart(profile.command, profile.args, workspaceRoot).catch((error) => {
      setStatusText(`LSP start failed: ${String(error)}`)
      return null
    })
    if (session) {
      setLspSessions([session])
      setStatusText('LSP session started')
    }
  }

  const jumpToLine = (line) => {
    if (!line || !editorApiRef.current) return
    editorApiRef.current.revealLine(line)
  }

  const startDebugSession = async () => {
    if (!activeFile) {
      setStatusText('Open a file before starting debug')
      return
    }
    const session = await debugStart(
      activeFile.languageId ?? activeLanguage.id,
      activeFile.path,
      cursor.line,
    ).catch((error) => {
      setStatusText(`Debug start failed: ${String(error)}`)
      return null
    })
    if (!session) return
    setDebugState((state) => applyDebugSession(state, session))
    jumpToLine(session.current_line)
    setStatusText('Debug session started')
  }

  const applyBreakpoints = async (nextState) => {
    if (!nextState.sessionId) return
    const updated = await debugSetBreakpoints(nextState.sessionId, nextState.breakpoints).catch(
      () => null,
    )
    if (updated) {
      setDebugState((state) => applyDebugSession(state, updated))
    }
  }

  const stepDebug = async () => {
    if (!debugState.sessionId) return
    const updated = await debugStepOver(debugState.sessionId).catch(() => null)
    if (!updated) return
    setDebugState((state) => applyDebugSession(state, updated))
    jumpToLine(updated.current_line)
  }

  const continueDebug = async () => {
    if (!debugState.sessionId) return
    const updated = await debugContinue(debugState.sessionId).catch(() => null)
    if (!updated) return
    setDebugState((state) => applyDebugSession(state, updated))
    jumpToLine(updated.current_line)
  }

  const stopDebugSession = async () => {
    if (!debugState.sessionId) return
    await debugStop(debugState.sessionId).catch(() => {})
    setDebugState(createDebugState())
    setStatusText('Debug session stopped')
  }

  const addBreakpointAtCursor = async () => {
    const nextState = toggleBreakpoint(debugState, cursor.line)
    setDebugState(nextState)
    await applyBreakpoints(nextState)
  }

  const addWatch = async () => {
    if (!debugState.sessionId) {
      setStatusText('Start debug session first')
      return
    }
    const expression = window.prompt('Watch expression')
    if (!expression) return
    const updated = await debugAddWatch(debugState.sessionId, expression).catch(() => null)
    if (!updated) return
    setDebugState((state) => applyDebugSession(state, updated))
  }

  useEffect(() => {
    if (!debugState.sessionId) return undefined
    const timer = setInterval(() => {
      debugGet(debugState.sessionId)
        .then((session) => {
          setDebugState((state) => applyDebugSession(state, session))
        })
        .catch(() => {})
    }, 1200)
    return () => clearInterval(timer)
  }, [debugState.sessionId])

  return (
    <div className={`ide-root ${theme === 'dark' ? 'theme-dark' : 'theme-light'}`}>
      <header className="title-bar">
        <div className="window-dots">
          <span />
          <span />
          <span />
        </div>
        <h1>Polyglot IDE</h1>
        <div className="title-actions">
          <button type="button" className="toggle-btn" onClick={() => setIsPaletteOpen(true)}>
            Command Palette
          </button>
          <button
            type="button"
            className="toggle-btn"
            onClick={() => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))}
          >
            Theme: {theme}
          </button>
        </div>
      </header>

      <nav className="language-tabs" aria-label="Language switcher">
        {LANGUAGES.map((language) => (
          <button
            key={language.id}
            type="button"
            className={`language-tab ${activeLanguageId === language.id ? 'is-active' : ''}`}
            onClick={() => handleLanguageSwitch(language.id)}
          >
            {language.name}
          </button>
        ))}
      </nav>

      <main className="workspace-main">
        <FileExplorer
          workspaceRoot={workspaceRoot}
          nodes={explorerNodes}
          selectedPath={activeFilePath}
          onOpenWorkspace={handleOpenWorkspace}
          onSelectPath={openFileNode}
          onRefresh={() => workspaceRoot && listDir(workspaceRoot).then(setExplorerNodes)}
        />
        <section className="editor-pane">
          <div className="editor-tabs">
            {openFiles.map((file) => (
              <button
                key={file.path}
                type="button"
                className={`editor-tab ${activeFilePath === file.path ? 'is-active' : ''}`}
                onClick={() => {
                  setActiveFilePath(file.path)
                  setActiveLanguageId(file.languageId)
                }}
              >
                {file.name}
                {file.dirty ? ' *' : ''}
              </button>
            ))}
          </div>
          <MonacoEditor
            value={code}
            language={activeFile?.languageId ?? activeLanguage.id}
            onChange={setActiveCode}
            onCursorChange={setCursor}
            diagnostics={lspInsights.diagnostics}
            onReady={(api) => {
              editorApiRef.current = api
            }}
          />
          <SearchPanel
            onSearch={runSearch}
            results={searchResults}
            onOpenResult={(hit) => openFileNode({ path: hit.path, name: hit.path.split('\\').pop(), is_dir: false })}
          />
        </section>

        <section className="viz-pane">
          <VisualizationTabs
            activeTab={activeVizTab}
            setActiveTab={setActiveVizTab}
            execution={execution}
            isRunning={isRunning}
          />
          <button type="button" className="minor-btn lsp-toggle" onClick={toggleLsp}>
            {lspSessions.length ? 'Stop LSP' : 'Start LSP'}
          </button>
        </section>
      </main>

      <BottomDock
        activeTab={activeDockTab}
        onTabChange={setActiveDockTab}
        terminalLines={terminalLines}
        terminalInput={terminalInput}
        onTerminalInput={setTerminalInput}
        onTerminalSend={sendTerminalLine}
        problems={problems}
        debugState={debugState}
        onDebugStart={startDebugSession}
        onDebugStep={stepDebug}
        onDebugContinue={continueDebug}
        onDebugStop={stopDebugSession}
        onDebugAddBreakpoint={addBreakpointAtCursor}
        onDebugAddWatch={addWatch}
        gitItems={gitItems}
        taskItems={DEFAULT_TASKS}
        testItems={DEFAULT_TESTS}
        lspSessions={lspSessions}
        lspInsights={lspInsights}
        onJumpToLine={jumpToLine}
        extensions={DEFAULT_EXTENSIONS}
      />

      <footer className="status-bar">
        <div className="status-actions">
          <button type="button" className="run-btn" onClick={handleRun} disabled={isRunning}>
            {isRunning ? 'Running...' : `Run ${activeLanguage.name}`}
          </button>
          <button type="button" className="clear-btn" onClick={handleSaveActive}>
            Save
          </button>
          {activeProcessId && (
            <button
              type="button"
              className="clear-btn"
              onClick={() => killProcess(activeProcessId)}
            >
              Stop
            </button>
          )}
          <button type="button" className="clear-btn" onClick={clearWorkspace}>
            Clear
          </button>
        </div>
        <div className="status-meta">
          <span>{activeLanguage.name}</span>
          <span>{statusText}</span>
          <span>
            Ln {cursor.line}, Col {cursor.col}
          </span>
        </div>
      </footer>

      <CommandPalette open={isPaletteOpen} onClose={() => setIsPaletteOpen(false)} commands={commands} />
    </div>
  )
}

export default App
