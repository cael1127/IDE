import { useEffect, useMemo, useState } from 'react'
import { readWorkspaceFile } from '../../bridge/tauriBridge'
import { DEFAULT_TASKS } from './taskCatalog'

const DEFAULT_LAUNCHES = [
  {
    id: 'launch-python-debugpy',
    name: 'Python: Attach debugpy adapter',
    command: 'python',
    args: ['-m', 'debugpy.adapter'],
  },
]

function parseJsonSafe(raw, fallback) {
  try {
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function useWorkspaceProfiles({ workspaceRoot }) {
  const [tasks, setTasks] = useState(DEFAULT_TASKS)
  const [launchProfiles, setLaunchProfiles] = useState(DEFAULT_LAUNCHES)

  useEffect(() => {
    if (!workspaceRoot) {
      const timer = setTimeout(() => {
        setTasks(DEFAULT_TASKS)
        setLaunchProfiles(DEFAULT_LAUNCHES)
      }, 0)
      return () => clearTimeout(timer)
    }
    let cancelled = false
    const loadProfiles = async () => {
      const tasksPath = `${workspaceRoot}\\.vscode\\tasks.json`
      const launchPath = `${workspaceRoot}\\.vscode\\launch.json`
      const tasksRaw = await readWorkspaceFile(tasksPath).catch(() => '')
      const launchRaw = await readWorkspaceFile(launchPath).catch(() => '')

      const parsedTasks = parseJsonSafe(tasksRaw, {})
      const parsedLaunch = parseJsonSafe(launchRaw, {})

      const nextTasks = Array.isArray(parsedTasks.tasks)
        ? parsedTasks.tasks.map((task, idx) => ({
            id: task.label || `task-${idx}`,
            name: task.label || task.command || `Task ${idx + 1}`,
            command: task.command || 'echo',
            args: Array.isArray(task.args) ? task.args.map((entry) => String(entry)) : [],
          }))
        : DEFAULT_TASKS

      const nextLaunches = Array.isArray(parsedLaunch.configurations)
        ? parsedLaunch.configurations
            .filter((cfg) => cfg.command || cfg.adapterCommand || cfg.runtimeExecutable)
            .map((cfg, idx) => ({
              id: cfg.name || `launch-${idx}`,
              name: cfg.name || `Launch ${idx + 1}`,
              command: cfg.adapterCommand || cfg.runtimeExecutable || cfg.command,
              args: Array.isArray(cfg.args) ? cfg.args.map((entry) => String(entry)) : [],
            }))
        : DEFAULT_LAUNCHES

      if (cancelled) return
      setTasks(nextTasks.length ? nextTasks : DEFAULT_TASKS)
      setLaunchProfiles(nextLaunches.length ? nextLaunches : DEFAULT_LAUNCHES)
    }
    loadProfiles()
    return () => {
      cancelled = true
    }
  }, [workspaceRoot])

  const profileCommands = useMemo(
    () => [
      ...tasks.map((task) => ({
        id: `task-${task.id}`,
        label: `Tasks: ${task.name}`,
        profileType: 'task',
        profile: task,
      })),
      ...launchProfiles.map((profile) => ({
        id: `launch-${profile.id}`,
        label: `Debug: ${profile.name}`,
        profileType: 'launch',
        profile,
      })),
    ],
    [tasks, launchProfiles],
  )

  return {
    tasks,
    launchProfiles,
    profileCommands,
  }
}
