function normalizeCode(code) {
  return code.replace(/\r\n/g, '\n').trim()
}

function createModifiedResult(languageName) {
  return {
    output: `[Modified - showing estimated output]\ncustom code - output simulated (${languageName})`,
    variables: [
      { name: 'simulated_flag', type: 'boolean', value: true },
      { name: 'estimated_result', type: 'string', value: 'preview-only' },
      { name: 'active_language', type: 'string', value: languageName },
    ],
    trace: [
      { step: 1, line: 1, description: 'Parsed custom source input', vars_changed: ['active_language'] },
      { step: 2, line: 2, description: 'Generated placeholder runtime values', vars_changed: ['estimated_result'] },
      { step: 3, line: 3, description: 'Rendered simulated console output', vars_changed: ['simulated_flag'] },
    ],
    structures: [{ type: 'dict', name: 'simulated_state', data: { status: 'ok', mode: 'preview' } }],
    chart_data: null,
    error: null,
  }
}

export function simulateExecution(code, activeLanguage, allLanguages) {
  const trimmed = normalizeCode(code)

  if (!trimmed) {
    return {
      result: {
        output: 'Nothing to run.',
        variables: [],
        trace: [],
        structures: [],
        chart_data: null,
        error: null,
      },
      mode: 'blank',
      sourceLanguage: activeLanguage.id,
    }
  }

  const matchedLanguage = allLanguages.find((lang) => normalizeCode(lang.starter) === trimmed)
  if (matchedLanguage) {
    return {
      result: matchedLanguage.result,
      mode: 'starter-match',
      sourceLanguage: matchedLanguage.id,
    }
  }

  return {
    result: createModifiedResult(activeLanguage.name),
    mode: 'modified',
    sourceLanguage: activeLanguage.id,
  }
}
