import { useEffect, useState } from 'react'
import { lspAnalyzeDocument, lspSend, lspStart, lspStop } from '../../bridge/tauriBridge'
import { LSP_PROFILES } from './lspProfiles'

const EMPTY_INSIGHTS = {
  diagnostics: [],
  symbols: [],
  references: [],
  language: '',
  path: '',
}

export function useLspInsights({ activeFile, activeLanguageId, workspaceRoot }) {
  const [lspSessions, setLspSessions] = useState([])
  const [lspInsights, setLspInsights] = useState(EMPTY_INSIGHTS)
  const [lspStatus, setLspStatus] = useState('disconnected')
  const [lspError, setLspError] = useState('')

  useEffect(() => {
    if (!activeFile) {
      const resetTimer = setTimeout(() => setLspInsights(EMPTY_INSIGHTS), 0)
      return () => clearTimeout(resetTimer)
    }
    const timer = setTimeout(async () => {
      const result = await lspAnalyzeDocument(
        activeFile.languageId ?? activeLanguageId,
        activeFile.path,
        activeFile.content,
      ).catch(() => null)
      if (result) setLspInsights(result)
    }, 220)
    return () => clearTimeout(timer)
  }, [activeFile, activeLanguageId])

  const toggleSession = async () => {
    const active = lspSessions[0]
    if (active) {
      setLspStatus('stopping')
      await lspStop(active.id).catch(() => {})
      setLspSessions([])
      setLspStatus('disconnected')
      return
    }
    if (!workspaceRoot) return
    const language = activeFile?.languageId ?? activeLanguageId
    const profile = LSP_PROFILES[language]
    if (!profile) return
    setLspStatus('starting')
    setLspError('')
    const session = await lspStart(profile.command, profile.args, workspaceRoot).catch((error) => {
      setLspStatus('error')
      setLspError(String(error))
      return null
    })
    if (session) {
      const initPayload = JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          processId: null,
          rootUri: `file://${workspaceRoot.replaceAll('\\', '/')}`,
          capabilities: {},
        },
      })
      const packet = `Content-Length: ${initPayload.length}\r\n\r\n${initPayload}`
      await lspSend(session.id, packet).catch(() => {})
      setLspSessions([session])
      setLspStatus('running')
    }
  }

  return {
    lspSessions,
    lspInsights,
    lspStatus,
    lspError,
    toggleSession,
  }
}
