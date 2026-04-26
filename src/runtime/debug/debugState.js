export function createDebugState() {
  return {
    sessionId: '',
    mode: 'idle',
    activeStep: 0,
    breakpoints: [],
    watches: [],
    callStack: [],
    currentLine: 1,
  }
}

export function toggleBreakpoint(state, line) {
  if (state.breakpoints.includes(line)) {
    return {
      ...state,
      breakpoints: state.breakpoints.filter((entry) => entry !== line),
    }
  }
  return {
    ...state,
    breakpoints: [...state.breakpoints, line].sort((a, b) => a - b),
  }
}

export function applyDebugSession(state, session) {
  return {
    ...state,
    sessionId: session.id ?? state.sessionId,
    mode: session.mode ?? state.mode,
    breakpoints: session.breakpoints ?? state.breakpoints,
    watches: session.watches ?? state.watches,
    callStack: session.call_stack ?? state.callStack,
    currentLine: session.current_line ?? state.currentLine,
    activeStep: Math.max((session.current_line ?? state.currentLine) - 1, 0),
  }
}
