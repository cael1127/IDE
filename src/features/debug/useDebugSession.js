import { useEffect, useState } from 'react'
import {
  debugAddWatch,
  debugContinue,
  debugGet,
  debugSetBreakpoints,
  debugStart,
  debugStepOver,
  debugStop,
} from '../../bridge/tauriBridge'
import { applyDebugSession, createDebugState, toggleBreakpoint } from '../../runtime/debug/debugState'

export function useDebugSession({ activeFile, activeLanguageId, cursorLine, onJumpToLine }) {
  const [debugState, setDebugState] = useState(createDebugState())

  useEffect(() => {
    if (!debugState.sessionId) return undefined
    const timer = setInterval(() => {
      debugGet(debugState.sessionId)
        .then((session) => setDebugState((state) => applyDebugSession(state, session)))
        .catch(() => {})
    }, 1200)
    return () => clearInterval(timer)
  }, [debugState.sessionId])

  const start = async () => {
    if (!activeFile) return
    const session = await debugStart(
      activeFile.languageId ?? activeLanguageId,
      activeFile.path,
      cursorLine,
    ).catch(() => null)
    if (!session) return
    setDebugState((state) => applyDebugSession(state, session))
    onJumpToLine?.(session.current_line)
  }

  const step = async () => {
    if (!debugState.sessionId) return
    const session = await debugStepOver(debugState.sessionId).catch(() => null)
    if (!session) return
    setDebugState((state) => applyDebugSession(state, session))
    onJumpToLine?.(session.current_line)
  }

  const continueRun = async () => {
    if (!debugState.sessionId) return
    const session = await debugContinue(debugState.sessionId).catch(() => null)
    if (!session) return
    setDebugState((state) => applyDebugSession(state, session))
    onJumpToLine?.(session.current_line)
  }

  const stop = async () => {
    if (!debugState.sessionId) return
    await debugStop(debugState.sessionId).catch(() => {})
    setDebugState(createDebugState())
  }

  const addBreakpointAtCursor = async () => {
    const next = toggleBreakpoint(debugState, cursorLine)
    setDebugState(next)
    if (!next.sessionId) return
    const session = await debugSetBreakpoints(next.sessionId, next.breakpoints).catch(() => null)
    if (!session) return
    setDebugState((state) => applyDebugSession(state, session))
  }

  const addWatchPrompt = async () => {
    if (!debugState.sessionId) return
    const expression = window.prompt('Watch expression')
    if (!expression) return
    const session = await debugAddWatch(debugState.sessionId, expression).catch(() => null)
    if (!session) return
    setDebugState((state) => applyDebugSession(state, session))
  }

  return {
    debugState,
    start,
    step,
    continueRun,
    stop,
    addBreakpointAtCursor,
    addWatchPrompt,
  }
}
