import { useEffect, useState } from 'react'
import { systemHealth } from '../../bridge/tauriBridge'

const EMPTY_HEALTH = {
  workspace_open: false,
  workspace_trusted: false,
  execution_mode: 'local',
  active_processes: 0,
  active_debug_adapters: 0,
  active_lsp_sessions: 0,
  active_extension_hosts: 0,
}

export function useSystemHealth() {
  const [health, setHealth] = useState(EMPTY_HEALTH)

  useEffect(() => {
    let mounted = true
    const poll = async () => {
      const next = await systemHealth().catch(() => null)
      if (mounted && next) setHealth(next)
    }
    poll()
    const timer = setInterval(poll, 2000)
    return () => {
      mounted = false
      clearInterval(timer)
    }
  }, [])

  return health
}
