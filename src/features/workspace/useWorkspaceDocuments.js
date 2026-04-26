import { useCallback, useMemo, useState } from 'react'
import {
  createWorkspaceEntry,
  deleteWorkspaceEntry,
  getWorkspaceRoot,
  listDir,
  listWorkspaceTree,
  openWorkspace,
  pickWorkspaceDirectory,
  readWorkspaceFile,
  renameWorkspaceEntry,
  searchWorkspace,
  writeWorkspaceFile,
} from '../../bridge/tauriBridge'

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

function inferLanguage(path, fallback = 'plaintext') {
  const extension = path.split('.').pop()?.toLowerCase()
  return FILE_LANGUAGE_MAP[extension] ?? fallback
}

export function useWorkspaceDocuments() {
  const [workspaceRoot, setWorkspaceRoot] = useState('')
  const [explorerNodes, setExplorerNodes] = useState([])
  const [quickOpenFiles, setQuickOpenFiles] = useState([])
  const [openFiles, setOpenFiles] = useState([])
  const [activeFilePath, setActiveFilePath] = useState('')
  const [searchResults, setSearchResults] = useState([])

  const syncQuickOpen = useCallback((nodes) => {
    const stack = [...nodes]
    const files = []
    while (stack.length) {
      const current = stack.pop()
      if (!current) continue
      if (current.is_dir) {
        if (Array.isArray(current.children)) {
          stack.push(...current.children)
        }
      } else {
        files.push({ path: current.path, name: current.name })
      }
    }
    files.sort((a, b) => a.path.localeCompare(b.path))
    setQuickOpenFiles(files)
  }, [])

  const refreshExplorerTree = useCallback(
    async (rootPath) => {
      const base = rootPath || workspaceRoot
      if (!base) return
      const tree = await listWorkspaceTree(base).catch(async () => {
        const flat = await listDir(base).catch(() => [])
        return flat
      })
      setExplorerNodes(tree)
      syncQuickOpen(tree)
    },
    [workspaceRoot, syncQuickOpen],
  )

  const activeFile = useMemo(
    () => openFiles.find((entry) => entry.path === activeFilePath) ?? null,
    [openFiles, activeFilePath],
  )

  const initializeWorkspace = useCallback(async () => {
    const root = await getWorkspaceRoot().catch(() => null)
    if (!root) return
    setWorkspaceRoot(root)
    await refreshExplorerTree(root)
  }, [refreshExplorerTree])

  const openWorkspacePrompt = useCallback(async () => {
    const candidate = await pickWorkspaceDirectory()
    if (!candidate) return false
    await openWorkspace(candidate)
    setWorkspaceRoot(candidate)
    await refreshExplorerTree(candidate)
    setOpenFiles([])
    setActiveFilePath('')
    setSearchResults([])
    setQuickOpenFiles([])
    return true
  }, [refreshExplorerTree])

  const openNode = useCallback(
    async (node) => {
      if (node.is_dir) return
      if (openFiles.some((file) => file.path === node.path)) {
        setActiveFilePath(node.path)
        return
      }
      const content = await readWorkspaceFile(node.path)
      const languageId = inferLanguage(node.path, 'javascript')
      setOpenFiles((files) => [...files, { ...node, languageId, content, dirty: false }])
      setActiveFilePath(node.path)
    },
    [openFiles],
  )

  const saveActiveFile = useCallback(async () => {
    if (!activeFile) return
    await writeWorkspaceFile(activeFile.path, activeFile.content)
    setOpenFiles((files) =>
      files.map((file) => (file.path === activeFile.path ? { ...file, dirty: false } : file)),
    )
  }, [activeFile])

  const setActiveCode = useCallback(
    (nextCode) => {
      if (!activeFile) return
      setOpenFiles((files) =>
        files.map((file) =>
          file.path === activeFile.path ? { ...file, content: nextCode, dirty: true } : file,
        ),
      )
    },
    [activeFile],
  )

  const setActiveFileLanguage = useCallback(
    (languageId) => {
      if (!activeFile) return
      setOpenFiles((files) =>
        files.map((file) =>
          file.path === activeFile.path ? { ...file, languageId, dirty: true } : file,
        ),
      )
    },
    [activeFile],
  )

  const runSearch = useCallback(async (query) => {
    const hits = await searchWorkspace(query)
    setSearchResults(hits)
  }, [])

  const openQuickFile = useCallback(
    async (file) => {
      await openNode({ path: file.path, name: file.name, is_dir: false })
    },
    [openNode],
  )

  const createEntryPrompt = useCallback(
    async (entryType = 'file') => {
      if (!workspaceRoot) return
      const relative = window.prompt(
        entryType === 'directory' ? 'Create folder (relative path)' : 'Create file (relative path)',
      )
      if (!relative) return
      const path = `${workspaceRoot}\\${relative}`
      await createWorkspaceEntry(path, entryType).catch(() => {})
      await refreshExplorerTree(workspaceRoot)
    },
    [workspaceRoot, refreshExplorerTree],
  )

  const renameEntryPrompt = useCallback(
    async (fromPath) => {
      if (!fromPath) return
      const toPath = window.prompt('Rename to (full path)', fromPath)
      if (!toPath || toPath === fromPath) return
      await renameWorkspaceEntry(fromPath, toPath).catch(() => {})
      await refreshExplorerTree(workspaceRoot)
      if (activeFilePath === fromPath) {
        setActiveFilePath(toPath)
      }
      setOpenFiles((files) =>
        files.map((file) =>
          file.path === fromPath ? { ...file, path: toPath, name: toPath.split('\\').pop() } : file,
        ),
      )
    },
    [workspaceRoot, refreshExplorerTree, activeFilePath],
  )

  const closeFile = useCallback(
    (path) => {
      setOpenFiles((files) => files.filter((file) => file.path !== path))
      if (activeFilePath === path) {
        const remaining = openFiles.filter((file) => file.path !== path)
        setActiveFilePath(remaining[remaining.length - 1]?.path ?? '')
      }
    },
    [activeFilePath, openFiles],
  )

  const deleteEntry = useCallback(
    async (path) => {
      if (!path) return
      await deleteWorkspaceEntry(path).catch(() => {})
      await refreshExplorerTree(workspaceRoot)
      closeFile(path)
    },
    [workspaceRoot, refreshExplorerTree, closeFile],
  )

  const togglePin = useCallback((path) => {
    setOpenFiles((files) =>
      files.map((file) =>
        file.path === path ? { ...file, pinned: !file.pinned } : file,
      ),
    )
  }, [])

  const moveFile = useCallback((path, targetIndex) => {
    setOpenFiles((files) => {
      const index = files.findIndex((file) => file.path === path)
      if (index < 0 || targetIndex < 0 || targetIndex >= files.length) return files
      const next = [...files]
      const [item] = next.splice(index, 1)
      next.splice(targetIndex, 0, item)
      return next
    })
  }, [])

  return {
    workspaceRoot,
    explorerNodes,
    openFiles,
    activeFilePath,
    activeFile,
    searchResults,
    quickOpenFiles,
    setActiveFilePath,
    setExplorerNodes,
    initializeWorkspace,
    openWorkspacePrompt,
    openNode,
    openQuickFile,
    saveActiveFile,
    setActiveCode,
    setActiveFileLanguage,
    runSearch,
    refreshExplorerTree,
    createEntryPrompt,
    renameEntryPrompt,
    deleteEntry,
    closeFile,
    togglePin,
    moveFile,
  }
}
