import { useMemo } from 'react'

export function useProblemsModel({ runProblems, lspInsights, activeFile }) {
  return useMemo(() => {
    const lspProblems = (lspInsights?.diagnostics ?? []).map((diag) => ({
      source: 'lsp',
      fileName: activeFile?.name ?? '',
      line: diag.line,
      column: diag.column,
      severity: diag.severity,
      message: diag.message,
    }))
    return [...(runProblems ?? []), ...lspProblems]
  }, [runProblems, lspInsights, activeFile])
}
