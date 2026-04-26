import { useEffect, useMemo, useState } from 'react'
import ResizableSplit from './ResizableSplit'

const LAYOUT_KEY = 'jetbrains-ide-layout-v2'

const DEFAULT_LAYOUT = {
  leftWidth: 280,
  rightWidth: 360,
  bottomHeight: 260,
  leftCollapsed: false,
  rightCollapsed: false,
  bottomCollapsed: false,
}

const LAYOUT_PRESETS = {
  balanced: {
    leftWidth: 280,
    rightWidth: 360,
    bottomHeight: 260,
    leftCollapsed: false,
    rightCollapsed: false,
    bottomCollapsed: false,
  },
  focus: {
    leftWidth: 260,
    rightWidth: 320,
    bottomHeight: 220,
    leftCollapsed: true,
    rightCollapsed: true,
    bottomCollapsed: true,
  },
  review: {
    leftWidth: 320,
    rightWidth: 430,
    bottomHeight: 300,
    leftCollapsed: false,
    rightCollapsed: false,
    bottomCollapsed: false,
  },
}

export default function IdeShell({
  topBar,
  leftPane,
  centerPane,
  rightPane,
  bottomPane,
  statusBar,
}) {
  const [layout, setLayout] = useState(() => {
    try {
      const raw = window.localStorage.getItem(LAYOUT_KEY)
      if (!raw) return DEFAULT_LAYOUT
      return { ...DEFAULT_LAYOUT, ...JSON.parse(raw) }
    } catch {
      return DEFAULT_LAYOUT
    }
  })

  useEffect(() => {
    window.localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout))
  }, [layout])

  const leftStyle = useMemo(
    () => ({ width: layout.leftCollapsed ? 0 : `${layout.leftWidth}px` }),
    [layout.leftCollapsed, layout.leftWidth],
  )
  const rightStyle = useMemo(
    () => ({ width: layout.rightCollapsed ? 0 : `${layout.rightWidth}px` }),
    [layout.rightCollapsed, layout.rightWidth],
  )
  const bottomStyle = useMemo(
    () => ({ height: layout.bottomCollapsed ? 0 : `${layout.bottomHeight}px` }),
    [layout.bottomCollapsed, layout.bottomHeight],
  )

  const applyPreset = (preset) => {
    setLayout((current) => ({
      ...current,
      ...(LAYOUT_PRESETS[preset] ?? LAYOUT_PRESETS.balanced),
    }))
  }

  return (
    <div className="ide-shell-root">
      <div className="ide-shell-top">{topBar}</div>

      <div className="ide-shell-main">
        <aside className={`ide-shell-left ${layout.leftCollapsed ? 'is-collapsed' : ''}`} style={leftStyle}>
          {leftPane}
        </aside>
        {!layout.leftCollapsed && (
          <ResizableSplit
            direction="horizontal"
            onResize={({ dx }) =>
              setLayout((current) => ({
                ...current,
                leftWidth: Math.min(Math.max(current.leftWidth + dx, 220), 520),
              }))
            }
          />
        )}

        <section className="ide-shell-center-stack">
          <div className="ide-shell-center">{centerPane}</div>
          {!layout.bottomCollapsed && (
            <ResizableSplit
              direction="vertical"
              onResize={({ dy }) =>
                setLayout((current) => ({
                  ...current,
                  bottomHeight: Math.min(Math.max(current.bottomHeight - dy, 170), 460),
                }))
              }
            />
          )}
          <div className={`ide-shell-bottom ${layout.bottomCollapsed ? 'is-collapsed' : ''}`} style={bottomStyle}>
            {bottomPane}
          </div>
        </section>

        {!layout.rightCollapsed && (
          <ResizableSplit
            direction="horizontal"
            onResize={({ dx }) =>
              setLayout((current) => ({
                ...current,
                rightWidth: Math.min(Math.max(current.rightWidth - dx, 260), 620),
              }))
            }
          />
        )}
        <aside className={`ide-shell-right ${layout.rightCollapsed ? 'is-collapsed' : ''}`} style={rightStyle}>
          {rightPane}
        </aside>
      </div>

      <div className="ide-shell-status">{statusBar}</div>

      <div className="layout-toggle-row">
        <span className="layout-label">Layout</span>
        <button type="button" onClick={() => applyPreset('balanced')}>
          Balanced
        </button>
        <button type="button" onClick={() => applyPreset('focus')}>
          Focus
        </button>
        <button type="button" onClick={() => applyPreset('review')}>
          Review
        </button>
        <button
          type="button"
          onClick={() => setLayout((current) => ({ ...current, leftCollapsed: !current.leftCollapsed }))}
        >
          Toggle Left
        </button>
        <button
          type="button"
          onClick={() => setLayout((current) => ({ ...current, rightCollapsed: !current.rightCollapsed }))}
        >
          Toggle Right
        </button>
        <button
          type="button"
          onClick={() => setLayout((current) => ({ ...current, bottomCollapsed: !current.bottomCollapsed }))}
        >
          Toggle Bottom
        </button>
      </div>
    </div>
  )
}
