import { useCallback, useEffect, useState } from 'react'
import {
  dapListAdapters,
  dapSend,
  dapStartAdapter,
  dapStopAdapter,
  listenDapOutput,
} from '../../bridge/tauriBridge'

export function useDapTransport({ workspaceRoot }) {
  const [adapters, setAdapters] = useState([])
  const [adapterOutput, setAdapterOutput] = useState([])

  const refreshAdapters = useCallback(async () => {
    const current = await dapListAdapters().catch(() => [])
    setAdapters(current)
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      refreshAdapters()
    }, 0)
    return () => clearTimeout(timer)
  }, [refreshAdapters])

  useEffect(() => {
    let unlisten = () => {}
    ;(async () => {
      unlisten = await listenDapOutput((payload) => {
        setAdapterOutput((current) => [...current.slice(-300), payload])
      })
    })()
    return () => unlisten?.()
  }, [])

  const startAdapterPrompt = useCallback(async () => {
    const command = window.prompt('DAP adapter command', 'python')
    if (!command) return
    const argLine = window.prompt('DAP adapter args (space-separated)', '-m debugpy.adapter') || ''
    const args = argLine.trim() ? argLine.split(/\s+/) : []
    await dapStartAdapter(command, args, workspaceRoot || undefined).catch(() => {})
    await refreshAdapters()
  }, [workspaceRoot, refreshAdapters])

  const startAdapterProfile = useCallback(
    async (profile) => {
      if (!profile?.command) return
      await dapStartAdapter(profile.command, profile.args || [], workspaceRoot || undefined).catch(() => {})
      await refreshAdapters()
    },
    [workspaceRoot, refreshAdapters],
  )

  const stopAdapter = useCallback(
    async (id) => {
      if (!id) return
      await dapStopAdapter(id).catch(() => {})
      await refreshAdapters()
    },
    [refreshAdapters],
  )

  const sendInitialize = useCallback(
    async (id) => {
      if (!id) return
      const body = JSON.stringify({
        seq: 1,
        type: 'request',
        command: 'initialize',
        arguments: {
          clientID: 'polyglot-ide',
          clientName: 'Polyglot IDE',
          adapterID: 'generic',
          linesStartAt1: true,
          columnsStartAt1: true,
          pathFormat: 'path',
          supportsVariableType: true,
        },
      })
      const packet = `Content-Length: ${body.length}\r\n\r\n${body}`
      await dapSend(id, packet).catch(() => {})
    },
    [],
  )

  return {
    adapters,
    adapterOutput,
    refreshAdapters,
    startAdapterPrompt,
    startAdapterProfile,
    stopAdapter,
    sendInitialize,
  }
}
