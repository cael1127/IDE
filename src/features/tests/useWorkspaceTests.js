import { useEffect, useMemo, useState } from 'react'
import { readWorkspaceFile } from '../../bridge/tauriBridge'

function inferTestCommand(workspaceRoot, packageScripts) {
  if (packageScripts?.test) {
    return { command: 'npm', args: ['run', 'test'], cwd: workspaceRoot }
  }
  return { command: 'npm', args: ['run', 'lint'], cwd: workspaceRoot }
}

function scoreTest(path) {
  const lower = path.toLowerCase()
  if (lower.includes('__tests__')) return 3
  if (lower.includes('.spec.')) return 2
  if (lower.includes('.test.')) return 2
  if (lower.includes('test_')) return 1
  return 0
}

export function useWorkspaceTests({ workspaceRoot, quickOpenFiles }) {
  const [packageScripts, setPackageScripts] = useState({})

  useEffect(() => {
    if (!workspaceRoot) {
      const timer = setTimeout(() => setPackageScripts({}), 0)
      return () => clearTimeout(timer)
    }
    let cancelled = false
    const loadPackage = async () => {
      const path = `${workspaceRoot}\\package.json`
      const raw = await readWorkspaceFile(path).catch(() => '')
      if (!raw) return
      try {
        const parsed = JSON.parse(raw)
        if (!cancelled) setPackageScripts(parsed.scripts || {})
      } catch {
        if (!cancelled) setPackageScripts({})
      }
    }
    loadPackage()
    return () => {
      cancelled = true
    }
  }, [workspaceRoot])

  const discoveredTests = useMemo(() => {
    return (quickOpenFiles || [])
      .filter((entry) => scoreTest(entry.path) > 0)
      .sort((a, b) => scoreTest(b.path) - scoreTest(a.path))
      .slice(0, 300)
      .map((entry, idx) => ({
        id: `test-file-${idx}`,
        name: entry.name,
        path: entry.path,
      }))
  }, [quickOpenFiles])

  const testProfiles = useMemo(() => {
    if (!workspaceRoot) return []
    const base = inferTestCommand(workspaceRoot, packageScripts)
    const profiles = [
      {
        id: 'run-all-tests',
        name: 'Run Workspace Tests',
        command: base.command,
        args: base.args,
      },
    ]
    if (discoveredTests.length) {
      profiles.push({
        id: 'run-focused-tests',
        name: 'Run Focused Test File',
        command: 'node',
        args: [discoveredTests[0].path],
      })
    }
    return profiles
  }, [workspaceRoot, packageScripts, discoveredTests])

  const commandEntries = useMemo(
    () =>
      testProfiles.map((profile) => ({
        id: `test-profile-${profile.id}`,
        label: `Tests: ${profile.name}`,
        profile,
      })),
    [testProfiles],
  )

  return {
    discoveredTests,
    testProfiles,
    commandEntries,
  }
}
