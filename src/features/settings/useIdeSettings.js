import { useEffect, useMemo, useState } from 'react'

const SETTINGS_KEY = 'polyglot-ide-settings-v1'

const DEFAULT_SETTINGS = {
  theme: 'dark',
  fontSize: 14,
  wordWrap: 'off',
  minimap: true,
  executionMode: 'local',
}

export function useIdeSettings() {
  const [settings, setSettings] = useState(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY)
      if (!raw) return DEFAULT_SETTINGS
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }
    } catch {
      return DEFAULT_SETTINGS
    }
  })

  useEffect(() => {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  }, [settings])

  const actions = useMemo(
    () => ({
      setTheme: (theme) => setSettings((current) => ({ ...current, theme })),
      setFontSize: (fontSize) => setSettings((current) => ({ ...current, fontSize })),
      setWordWrap: (wordWrap) => setSettings((current) => ({ ...current, wordWrap })),
      setMinimap: (minimap) => setSettings((current) => ({ ...current, minimap })),
      setExecutionMode: (executionMode) =>
        setSettings((current) => ({ ...current, executionMode })),
    }),
    [],
  )

  return { settings, ...actions }
}
