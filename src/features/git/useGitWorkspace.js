import { useCallback, useState } from 'react'
import {
  gitCheckout,
  gitCheckoutNew,
  gitCommit,
  gitCurrentBranch,
  gitDiff,
  gitListBranches,
  gitPull,
  gitPush,
  gitStage,
  gitStatus,
  gitUnstage,
} from '../../bridge/tauriBridge'

export function useGitWorkspace({ workspaceRoot }) {
  const [gitItems, setGitItems] = useState([])
  const [activeDiffPath, setActiveDiffPath] = useState('')
  const [activeDiffText, setActiveDiffText] = useState('')
  const [currentBranch, setCurrentBranch] = useState('')
  const [branches, setBranches] = useState([])

  const refreshBranches = useCallback(async () => {
    if (!workspaceRoot) {
      setCurrentBranch('')
      setBranches([])
      return
    }
    const b = await gitCurrentBranch(workspaceRoot).catch(() => '')
    const list = await gitListBranches(workspaceRoot).catch(() => [])
    setCurrentBranch(b || '')
    setBranches(Array.isArray(list) ? list : [])
  }, [workspaceRoot])

  const refresh = useCallback(async () => {
    if (!workspaceRoot) return
    const status = await gitStatus(workspaceRoot).catch(() => [])
    setGitItems(status)
    await refreshBranches()
  }, [workspaceRoot, refreshBranches])

  const stageAll = useCallback(async () => {
    if (!workspaceRoot) return
    await gitStage(workspaceRoot, '.').catch(() => {})
    await refresh()
  }, [workspaceRoot, refresh])

  const unstageAll = useCallback(async () => {
    if (!workspaceRoot) return
    await gitUnstage(workspaceRoot, '.').catch(() => {})
    await refresh()
  }, [workspaceRoot, refresh])

  const commitPrompt = useCallback(async () => {
    if (!workspaceRoot) return
    const message = window.prompt('Commit message')
    if (!message) return
    await gitCommit(workspaceRoot, message).catch(() => {})
    await refresh()
  }, [workspaceRoot, refresh])

  const stagePath = useCallback(
    async (pathspec) => {
      if (!workspaceRoot || !pathspec) return
      await gitStage(workspaceRoot, pathspec).catch(() => {})
      await refresh()
    },
    [workspaceRoot, refresh],
  )

  const unstagePath = useCallback(
    async (pathspec) => {
      if (!workspaceRoot || !pathspec) return
      await gitUnstage(workspaceRoot, pathspec).catch(() => {})
      await refresh()
    },
    [workspaceRoot, refresh],
  )

  const showDiff = useCallback(
    async (pathspec) => {
      if (!workspaceRoot) return
      const result = await gitDiff(workspaceRoot, pathspec).catch(() => ({ diff: '' }))
      setActiveDiffPath(pathspec || '')
      setActiveDiffText(result.diff || '')
    },
    [workspaceRoot],
  )

  const checkout = useCallback(
    async (branch) => {
      if (!workspaceRoot || !branch) return
      await gitCheckout(workspaceRoot, branch).catch(() => {})
      await refresh()
    },
    [workspaceRoot, refresh],
  )

  const checkoutNew = useCallback(async () => {
    if (!workspaceRoot) return
    const name = window.prompt('New branch name')
    if (!name) return
    await gitCheckoutNew(workspaceRoot, name).catch(() => {})
    await refresh()
  }, [workspaceRoot, refresh])

  const pull = useCallback(async () => {
    if (!workspaceRoot) return
    await gitPull(workspaceRoot, null, null).catch(() => {})
    await refresh()
  }, [workspaceRoot, refresh])

  const pullCustom = useCallback(async () => {
    if (!workspaceRoot) return
    const spec = window.prompt('Pull: enter "remote" or "remote branch" (e.g. origin or origin main), or leave empty for git pull', '')
    if (spec == null) return
    if (!spec.trim()) {
      await gitPull(workspaceRoot, null, null).catch(() => {})
    } else {
      const parts = spec.trim().split(/\s+/)
      const remote = parts[0] || null
      const branch = parts[1] || null
      await gitPull(workspaceRoot, remote, branch).catch(() => {})
    }
    await refresh()
  }, [workspaceRoot, refresh])

  const push = useCallback(async () => {
    if (!workspaceRoot) return
    const useUpstream = window.confirm('Set upstream (-u) for this push?')
    await gitPush(workspaceRoot, { setUpstream: useUpstream }).catch(() => {})
    await refresh()
  }, [workspaceRoot, refresh])

  return {
    gitItems,
    activeDiffPath,
    activeDiffText,
    currentBranch,
    branches,
    refresh,
    stageAll,
    unstageAll,
    stagePath,
    unstagePath,
    showDiff,
    commitPrompt,
    checkout,
    checkoutNew,
    pull,
    pullCustom,
    push,
  }
}
