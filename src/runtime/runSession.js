export function createExecutionSession(result, mode = 'runtime') {
  return {
    id: crypto.randomUUID(),
    mode,
    timestamp: Date.now(),
    result,
  }
}

export function parseProcessOutput(lines) {
  const output = lines.map((line) => line.text).join('\n')
  return {
    output,
    variables: [],
    trace: [],
    structures: [],
    chart_data: null,
    error: null,
  }
}
