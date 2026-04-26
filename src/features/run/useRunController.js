import { useCallback, useEffect, useState } from 'react'
import {
  detectRuntime,
  killProcess,
  listenProcessExit,
  listenProcessOutput,
  sendProcessInput,
  startProcessProfile,
} from '../../bridge/tauriBridge'
import { createExecutionSession, parseProcessOutput } from '../../runtime/runSession'

const RUN_CONFIGS = {
  python: (file) => ({ command: 'python', args: [file.path] }),
  javascript: (file) => ({ command: 'node', args: [file.path] }),
  typescript: (file) => ({ command: 'ts-node', args: [file.path] }),
  ruby: (file) => ({ command: 'ruby', args: [file.path] }),
  php: (file) => ({ command: 'php', args: [file.path] }),
  go: (file) => ({ command: 'go', args: ['run', file.path] }),
  rust: () => ({ command: 'cargo', args: ['run'] }),
}

export function useRunController({
  workspaceRoot,
  activeFile,
  activeLanguageId,
  fallbackRunner,
  executionMode = 'local',
}) {
  const [isRunning, setIsRunning] = useState(false)
  const [statusText, setStatusText] = useState('Ready')
  const [terminalLines, setTerminalLines] = useState([])
  const [terminalInput, setTerminalInput] = useState('')
  const [activeProcessId, setActiveProcessId] = useState('')
  const [execution, setExecution] = useState(null)
  const [runProblems, setRunProblems] = useState([])

  useEffect(() => {
    let unlistenOutput = () => {}
    let unlistenExit = () => {}
    ;(async () => {
      unlistenOutput = await listenProcessOutput((payload) => {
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
        setIsRunning(false)
      })
    })()
    return () => {
      unlistenOutput?.()
      unlistenExit?.()
    }
  }, [])

  const languageId = activeFile?.languageId ?? activeLanguageId

  const runActive = useCallback(async (code, activeLanguage) => {
    setRunProblems([])
    const runtime = await detectRuntime(languageId).catch(() => ({
      available: false,
      message: 'Runtime detection unavailable',
    }))
    setStatusText(runtime.message)
    setIsRunning(true)
    setTerminalLines([])

    if (runtime.available && activeFile && RUN_CONFIGS[languageId]) {
      const config = RUN_CONFIGS[languageId](activeFile)
      const started = await startProcessProfile({
        command: config.command,
        args: config.args,
        cwd: workspaceRoot || undefined,
        execution_mode: executionMode,
      }).catch((error) => {
        const problem = {
          source: 'run',
          severity: 'error',
          line: 1,
          column: 1,
          message: String(error),
        }
        setRunProblems([problem])
        return null
      })
      if (!started) {
        setIsRunning(false)
        return
      }
      setActiveProcessId(started.id)
      setStatusText('Running...')
      return
    }

    const fallback = fallbackRunner(code, activeLanguage)
    setExecution(createExecutionSession(fallback.result, fallback.mode))
    setStatusText(fallback.mode === 'modified' ? 'Fallback simulation mode' : 'Simulation complete')
    setIsRunning(false)
  }, [activeFile, executionMode, fallbackRunner, languageId, workspaceRoot])

  const runTaskProfile = useCallback(
    async (profile) => {
      if (!profile?.command) return
      setRunProblems([])
      setIsRunning(true)
      setTerminalLines([])
      const started = await startProcessProfile({
        command: profile.command,
        args: profile.args || [],
        cwd: workspaceRoot || undefined,
        execution_mode: executionMode,
      }).catch((error) => {
        const problem = {
          source: 'run',
          severity: 'error',
          line: 1,
          column: 1,
          message: String(error),
        }
        setRunProblems([problem])
        return null
      })
      if (!started) {
        setIsRunning(false)
        return
      }
      setActiveProcessId(started.id)
      setStatusText(`Running task: ${profile.name || profile.command}`)
    },
    [executionMode, workspaceRoot],
  )

  const sendTerminalLine = useCallback(async () => {
    if (!terminalInput.trim()) return
    if (activeProcessId) {
      await sendProcessInput(activeProcessId, `${terminalInput}\n`).catch((error) =>
        setRunProblems((current) => [
          ...current,
          {
            source: 'run',
            severity: 'error',
            line: 1,
            column: 1,
            message: String(error),
          },
        ]),
      )
    }
    setTerminalInput('')
  }, [terminalInput, activeProcessId])

  const stopRun = useCallback(async () => {
    if (!activeProcessId) return
    await killProcess(activeProcessId).catch(() => {})
    setActiveProcessId('')
    setIsRunning(false)
    setStatusText('Run stopped')
  }, [activeProcessId])

  const clearRunState = useCallback(() => {
    setExecution(null)
    setTerminalLines([])
    setRunProblems([])
    setStatusText('Run state cleared')
  }, [])

  return {
    isRunning,
    statusText,
    terminalLines,
    terminalInput,
    setTerminalInput,
    activeProcessId,
    execution,
    runProblems,
    runActive,
    runTaskProfile,
    sendTerminalLine,
    stopRun,
    clearRunState,
  }
}
